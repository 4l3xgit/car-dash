import { describe, expect, it } from 'vitest'
import { RealSpotify, type PendingSignIn, type SpotifyDeps } from '../src/services/real/spotify'
import { SpotifyError } from '../src/services/types'
import { FakeStorage } from '../src/testing/fakes'

/**
 * The real Spotify adapter against a scripted `fetch`: what it sends, how it
 * renews tokens and how it names failures. (The app's behaviour on top of the
 * Spotify service is tested through FakeSpotify in real-player.test.tsx.)
 */

const NOW = 1_000_000
// Example from RFC 7636 appendix B.
const RFC7636_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
const RFC7636_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
const REDIRECT = 'https://4l3xgit.github.io/car-dash/'

interface Call {
  url: string
  method: string
  headers: Record<string, string>
  body: string | undefined
}
type Answer = { status: number; body?: unknown } | Error

function setup(opts: { tokens?: { accessToken: string; refreshToken: string; expiresAt: number } | null; pending?: PendingSignIn | null } = {}) {
  const storage = new FakeStorage().seed({
    spotifyTokens: opts.tokens === undefined ? { accessToken: 'good', refreshToken: 'refresh-1', expiresAt: NOW + 3_600_000 } : opts.tokens,
  })
  const calls: Call[] = []
  const answers: Answer[] = []
  let pending: PendingSignIn | null = opts.pending ?? null
  const navigated: string[] = []
  let time = NOW
  const deps: SpotifyDeps = {
    storage,
    fetch: (async (url: string, init: RequestInit) => {
      calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, body: init.body as string | undefined })
      const answer = answers.shift() ?? { status: 204 }
      if (answer instanceof Error) throw answer
      const text = answer.body === undefined ? '' : JSON.stringify(answer.body)
      return { status: answer.status, ok: answer.status >= 200 && answer.status < 300, text: async () => text }
    }) as unknown as typeof fetch,
    now: () => time,
    clientId: 'client-1',
    scopes: 'a b',
    redirectUri: REDIRECT,
    navigate: (url) => navigated.push(url),
    pending: {
      read: () => pending,
      write: (value) => {
        pending = value
      },
      clear: () => {
        pending = null
      },
    },
    randomString: (n) => (n === 64 ? RFC7636_VERIFIER : 'x'.repeat(n)),
    sha256: (text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
  }
  const spotify = new RealSpotify(deps)
  const statuses: string[] = []
  spotify.onStatusChange((s) => statuses.push(s))
  return {
    spotify,
    storage,
    calls,
    navigated,
    statuses,
    answer: (...a: Answer[]) => answers.push(...a),
    advance: (ms: number) => {
      time += ms
    },
    pending: () => pending,
  }
}

const tokenReply = { status: 200, body: { access_token: 'fresh', refresh_token: 'refresh-2', expires_in: 3600 } }
const apiError = (status: number, reason: string, message = '') => ({ status, body: { error: { status, reason, message } } })

describe('connection', () => {
  it('is connected when tokens are saved, and disconnect forgets them', async () => {
    const { spotify, storage, statuses } = setup()
    expect(spotify.status()).toBe('connected')

    await spotify.disconnect()

    expect(spotify.status()).toBe('disconnected')
    expect(storage.document().spotifyTokens).toBeNull()
    expect(statuses).toEqual(['disconnected'])
  })

  it('connect sends the browser to Spotify with a PKCE challenge, the redirect URI and the scopes', async () => {
    const { spotify, navigated, pending } = setup({ tokens: null })

    await spotify.connect()

    const url = new URL(navigated[0] ?? '')
    expect(url.origin + url.pathname).toBe('https://accounts.spotify.com/authorize')
    const q = url.searchParams
    expect(q.get('client_id')).toBe('client-1')
    expect(q.get('response_type')).toBe('code')
    expect(q.get('redirect_uri')).toBe(REDIRECT)
    expect(q.get('scope')).toBe('a b')
    expect(q.get('code_challenge_method')).toBe('S256')
    expect(pending()?.verifier).toBe(RFC7636_VERIFIER)
    expect(q.get('code_challenge')).toBe(RFC7636_CHALLENGE)
    expect(q.get('state')).toBe(pending()?.state)
  })

  describe('coming back from Spotify', () => {
    const pending = { verifier: 'v'.repeat(64), state: 'st' }

    it('swaps the code for tokens, saves them and becomes connected', async () => {
      const t = setup({ tokens: null, pending })
      t.answer(tokenReply)

      await t.spotify.finishSignIn('?code=abc&state=st')

      expect(t.spotify.status()).toBe('connected')
      expect(t.statuses).toEqual(['connected'])
      expect(t.storage.document().spotifyTokens).toEqual({ accessToken: 'fresh', refreshToken: 'refresh-2', expiresAt: NOW + 3_600_000 })
      const call = t.calls[0]
      expect(call?.url).toBe('https://accounts.spotify.com/api/token')
      const form = new URLSearchParams(call?.body)
      expect(Object.fromEntries(form)).toEqual({
        grant_type: 'authorization_code',
        code: 'abc',
        redirect_uri: REDIRECT,
        client_id: 'client-1',
        code_verifier: pending.verifier,
      })
      expect(t.pending()).toBeNull()
      expect(t.spotify.connectProblem()).toBeNull()
    })

    it('ignores a page that did not come back from Spotify', async () => {
      const t = setup({ tokens: null })
      expect(await t.spotify.finishSignIn('')).toBe(false)
      expect(await t.spotify.finishSignIn('?foo=1')).toBe(false)
      expect(t.calls).toEqual([])
    })

    it('reports a missing verifier (the sign-in started somewhere else)', async () => {
      const t = setup({ tokens: null, pending: null })

      await t.spotify.finishSignIn('?code=abc&state=st')

      expect(t.spotify.connectProblem()).toBe('no-verifier')
      expect(t.spotify.status()).toBe('disconnected')
      expect(t.calls).toEqual([])
    })

    it('reports a state that does not match', async () => {
      const t = setup({ tokens: null, pending })

      await t.spotify.finishSignIn('?code=abc&state=other')

      expect(t.spotify.connectProblem()).toBe('state-mismatch')
      expect(t.calls).toEqual([])
    })

    it('reports a refusal, and a failed exchange', async () => {
      const denied = setup({ tokens: null, pending })
      await denied.spotify.finishSignIn('?error=access_denied&state=st')
      expect(denied.spotify.connectProblem()).toBe('denied')

      const bad = setup({ tokens: null, pending })
      bad.answer({ status: 400, body: { error: 'invalid_grant' } })
      await bad.spotify.finishSignIn('?code=abc&state=st')
      expect(bad.spotify.connectProblem()).toBe('failed')

      const offline = setup({ tokens: null, pending })
      offline.answer(new TypeError('offline'))
      await offline.spotify.finishSignIn('?code=abc&state=st')
      expect(offline.spotify.connectProblem()).toBe('failed')
    })

    it('forgets the problem when connecting again', async () => {
      const t = setup({ tokens: null, pending: null })
      await t.spotify.finishSignIn('?code=abc&state=st')
      expect(t.spotify.connectProblem()).toBe('no-verifier')

      await t.spotify.connect()

      expect(t.spotify.connectProblem()).toBeNull()
    })
  })
})

describe('tokens', () => {
  it('sends the saved access token', async () => {
    const t = setup()
    t.answer({ status: 204 })

    await t.spotify.getPlayback()

    expect(t.calls[0]?.headers.Authorization).toBe('Bearer good')
    expect(t.calls).toHaveLength(1)
  })

  it('renews a token that is about to expire before using it, and saves the new one', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW + 30_000 } })
    t.answer(tokenReply, { status: 204 })

    await t.spotify.getPlayback()

    expect(new URLSearchParams(t.calls[0]?.body).get('refresh_token')).toBe('refresh-1')
    expect(new URLSearchParams(t.calls[0]?.body).get('grant_type')).toBe('refresh_token')
    expect(t.calls[1]?.headers.Authorization).toBe('Bearer fresh')
    expect(t.storage.document().spotifyTokens).toEqual({ accessToken: 'fresh', refreshToken: 'refresh-2', expiresAt: NOW + 3_600_000 })
  })

  it('keeps the old refresh token when Spotify does not send a new one', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.answer({ status: 200, body: { access_token: 'fresh', expires_in: 3600 } }, { status: 204 })

    await t.spotify.getPlayback()

    expect(t.storage.document().spotifyTokens?.refreshToken).toBe('refresh-1')
  })

  it('renews once and tries again when Spotify says 401', async () => {
    const t = setup()
    t.answer({ status: 401 }, tokenReply, { status: 204 })

    await t.spotify.pause()

    expect(t.calls.map((c) => c.url)).toEqual([
      'https://api.spotify.com/v1/me/player/pause',
      'https://accounts.spotify.com/api/token',
      'https://api.spotify.com/v1/me/player/pause',
    ])
    expect(t.calls[2]?.headers.Authorization).toBe('Bearer fresh')
  })

  it('a refused refresh means not connected: tokens are dropped and listeners told', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.answer({ status: 400, body: { error: 'invalid_grant' } })

    await expect(t.spotify.getPlayback()).rejects.toMatchObject({ kind: 'not-connected' })

    expect(t.spotify.status()).toBe('disconnected')
    expect(t.storage.document().spotifyTokens).toBeNull()
    expect(t.statuses).toEqual(['disconnected'])
  })

  it('a refresh that fails for lack of network keeps the connection', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.answer(new TypeError('offline'))

    await expect(t.spotify.getPlayback()).rejects.toMatchObject({ kind: 'network' })

    expect(t.spotify.status()).toBe('connected')
  })

  it('shares one renewal between calls made at the same time', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.answer(tokenReply, { status: 204 }, { status: 204 })

    await Promise.all([t.spotify.getPlayback(), t.spotify.getPlayback()])

    expect(t.calls.filter((c) => c.url.includes('/api/token'))).toHaveLength(1)
  })

  it('is not connected without tokens', async () => {
    const t = setup({ tokens: null })

    await expect(t.spotify.getPlayback()).rejects.toMatchObject({ kind: 'not-connected' })
    expect(t.calls).toEqual([])
  })

  it('does not overwrite other saved settings when tokens change', async () => {
    const t = setup({ tokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.storage.seed({ theme: 'night', spotifyTokens: { accessToken: 'old', refreshToken: 'refresh-1', expiresAt: NOW - 1 } })
    t.answer(tokenReply, { status: 204 })

    await t.spotify.getPlayback()

    expect(t.storage.document().theme).toBe('night')
  })
})

describe('playback', () => {
  const track = {
    is_playing: true,
    progress_ms: 31_000,
    item: {
      name: 'Blue in Green',
      duration_ms: 337_000,
      artists: [{ name: 'Miles Davis' }, { name: 'Bill Evans' }],
      album: {
        images: [
          { url: 'https://i.scdn.co/big', width: 640 },
          { url: 'https://i.scdn.co/mid', width: 300 },
          { url: 'https://i.scdn.co/tiny', width: 64 },
        ],
      },
    },
  }

  it('reads track, artists, a mid-size cover, and the position', async () => {
    const t = setup()
    t.answer({ status: 200, body: track })

    expect(await t.spotify.getPlayback()).toEqual({
      track: 'Blue in Green',
      artist: 'Miles Davis, Bill Evans',
      artUrl: 'https://i.scdn.co/mid',
      isPlaying: true,
      progressMs: 31_000,
      durationMs: 337_000,
    })
  })

  it('is null when nothing is playing', async () => {
    const t = setup()
    t.answer({ status: 204 }, { status: 200, body: { is_playing: false, item: null } })

    expect(await t.spotify.getPlayback()).toBeNull()
    expect(await t.spotify.getPlayback()).toBeNull()
  })

  it('reads a podcast episode', async () => {
    const t = setup()
    t.answer({
      status: 200,
      body: { is_playing: false, progress_ms: 5, item: { name: 'Ep 4', duration_ms: 10, show: { name: 'The Show', images: [{ url: 'https://i.scdn.co/s' }] } } },
    })

    expect(await t.spotify.getPlayback()).toMatchObject({ track: 'Ep 4', artist: 'The Show', artUrl: 'https://i.scdn.co/s' })
  })
})

describe('commands', () => {
  it('sends each command to its endpoint, and any 2xx is success, with or without a body', async () => {
    const t = setup()
    t.answer({ status: 200, body: { ok: 1 } }, { status: 204 }, { status: 200 }, { status: 200, body: {} }, { status: 204 })

    await t.spotify.pause()
    await t.spotify.resume()
    await t.spotify.next()
    await t.spotify.previous()
    await t.spotify.playPlaylist('PL1')

    expect(t.calls.map((c) => `${c.method} ${c.url.replace('https://api.spotify.com', '')}`)).toEqual([
      'PUT /v1/me/player/pause',
      'PUT /v1/me/player/play',
      'POST /v1/me/player/next',
      'POST /v1/me/player/previous',
      'PUT /v1/me/player/play',
    ])
    expect(t.calls[1]?.body).toBeUndefined()
    expect(JSON.parse(t.calls[4]?.body ?? '')).toEqual({ context_uri: 'spotify:playlist:PL1' })
  })

  it('previous with no track before restarts the current one', async () => {
    const t = setup()
    t.answer(apiError(403, 'UNKNOWN', 'Player command failed: Restriction violated'), { status: 204 })

    await t.spotify.previous()

    expect(t.calls.map((c) => `${c.method} ${c.url.replace('https://api.spotify.com', '')}`)).toEqual([
      'POST /v1/me/player/previous',
      'PUT /v1/me/player/seek?position_ms=0',
    ])
  })

  it('names failures: Premium needed, no active device, anything else', async () => {
    const t = setup()
    const kindOf = async (fn: () => Promise<unknown>) => {
      try {
        await fn()
        return 'ok'
      } catch (e) {
        return e instanceof SpotifyError ? e.kind : 'other'
      }
    }
    t.answer(apiError(403, 'PREMIUM_REQUIRED', 'Player command failed: Premium required'))
    expect(await kindOf(() => t.spotify.pause())).toBe('premium-required')
    t.answer(apiError(403, 'PREMIUM_REQUIRED', 'Player command failed: Premium required'))
    expect(await kindOf(() => t.spotify.previous())).toBe('premium-required')
    t.answer(apiError(404, 'NO_ACTIVE_DEVICE', 'Player command failed: No active device found'))
    expect(await kindOf(() => t.spotify.next())).toBe('no-active-device')
    t.answer({ status: 500 })
    expect(await kindOf(() => t.spotify.next())).toBe('network')
    t.answer({ status: 429 })
    expect(await kindOf(() => t.spotify.getPlayback())).toBe('network')
    t.answer(new TypeError('Failed to fetch'))
    expect(await kindOf(() => t.spotify.getPlayback())).toBe('network')
  })
})
