import { SPOTIFY_CLIENT_ID, SPOTIFY_SCOPES } from '../../config'
import { loadDocument, updateDocument } from '../../storage/document'
import type { Cancel, ConnectProblem, Playback, Spotify, SpotifyStatus, Storage } from '../types'
import { SpotifyError } from '../types'

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const API = 'https://api.spotify.com'

/** A token this close to expiring is renewed before it is used. */
const REFRESH_MARGIN_MS = 60_000

/** What the page leaves behind for itself while the browser is away at Spotify. */
export interface PendingSignIn {
  verifier: string
  state: string
}

/** Everything the adapter takes from the browser, so tests can supply their own. */
export interface SpotifyDeps {
  storage: Storage
  fetch: typeof fetch
  now(): number
  clientId: string
  scopes: string
  /** Must match the redirect URI registered in the Spotify dashboard, byte for byte. */
  redirectUri: string
  /** Leave the page for Spotify's login. */
  navigate(url: string): void
  pending: { read(): PendingSignIn | null; write(value: PendingSignIn): void; clear(): void }
  /** A random string of `length` URL-safe characters. */
  randomString(length: number): string
  sha256(text: string): Promise<ArrayBuffer>
}

interface Reply {
  status: number
  json: unknown
}

const asRecord = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})

function base64Url(buffer: ArrayBuffer): string {
  let text = ''
  for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte)
  return btoa(text).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/** What a failed API answer means to the app. */
function errorFor({ status, json }: Reply): SpotifyError {
  const error = asRecord(asRecord(json).error)
  const reason = String(error.reason ?? '')
  const message = String(error.message ?? '')
  if (status === 401) return new SpotifyError('not-connected')
  if (status === 403 && (reason === 'PREMIUM_REQUIRED' || /premium/i.test(message))) return new SpotifyError('premium-required')
  if (status === 404 || reason === 'NO_ACTIVE_DEVICE') return new SpotifyError('no-active-device')
  // Anything else (rate limit, server trouble, a refused command): the call did not work, try again later.
  return new SpotifyError('network')
}

/** Largest enough for the tile, but not the 640px original. */
function pickArt(images: unknown): string | null {
  if (!Array.isArray(images)) return null
  const list = images.map(asRecord).filter((i) => typeof i.url === 'string')
  const big = list.filter((i) => typeof i.width === 'number' && i.width >= 160)
  const chosen = big.length > 0 ? big.reduce((a, b) => ((b.width as number) < (a.width as number) ? b : a)) : list[0]
  return chosen ? (chosen.url as string) : null
}

function toPlayback(json: unknown): Playback | null {
  const body = asRecord(json)
  const item = asRecord(body.item)
  if (typeof item.name !== 'string') return null
  const artists = Array.isArray(item.artists) ? item.artists.map((a) => String(asRecord(a).name ?? '')).filter(Boolean) : []
  const show = asRecord(item.show) // podcast episodes
  return {
    track: item.name,
    artist: artists.length > 0 ? artists.join(', ') : String(show.name ?? ''),
    artUrl: pickArt(asRecord(item.album).images) ?? pickArt(item.images) ?? pickArt(show.images),
    isPlaying: body.is_playing === true,
    progressMs: Number(body.progress_ms) || 0,
    durationMs: Number(item.duration_ms) || 0,
  }
}

export class RealSpotify implements Spotify {
  private listeners = new Set<(status: SpotifyStatus) => void>()
  private problem: ConnectProblem | null = null
  private refreshing: Promise<string> | null = null

  constructor(private readonly deps: SpotifyDeps) {}

  // ---- connection

  status(): SpotifyStatus {
    return loadDocument(this.deps.storage).spotifyTokens ? 'connected' : 'disconnected'
  }

  onStatusChange(listener: (status: SpotifyStatus) => void): Cancel {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  connectProblem(): ConnectProblem | null {
    return this.problem
  }

  async connect(): Promise<void> {
    this.setProblem(null)
    const { deps } = this
    const verifier = deps.randomString(64)
    const state = deps.randomString(16)
    deps.pending.write({ verifier, state })
    const query = new URLSearchParams({
      client_id: deps.clientId,
      response_type: 'code',
      redirect_uri: deps.redirectUri,
      state,
      scope: deps.scopes,
      code_challenge_method: 'S256',
      code_challenge: base64Url(await deps.sha256(verifier)),
    })
    deps.navigate(`${AUTHORIZE_URL}?${query}`)
  }

  async disconnect(): Promise<void> {
    this.setProblem(null)
    this.saveTokens(null)
  }

  /**
   * The page was opened from Spotify's redirect (`?code=&state=` or `?error=`):
   * finish the sign-in. Failures show up as `connectProblem`. Returns false if
   * the query is not a sign-in return.
   */
  async finishSignIn(search: string): Promise<boolean> {
    const params = new URLSearchParams(search)
    if (!params.has('code') && !params.has('error')) return false
    const pending = this.deps.pending.read()
    this.deps.pending.clear()
    if (params.has('error')) {
      this.setProblem(params.get('error') === 'access_denied' ? 'denied' : 'failed')
    } else if (!pending) {
      // Spotify sent us back, but the page that started the sign-in left nothing here
      // (another browser context, e.g. an in-app sheet with its own storage).
      this.setProblem('no-verifier')
    } else if (params.get('state') !== pending.state) {
      this.setProblem('state-mismatch')
    } else {
      const body = await this.tokenRequest({
        grant_type: 'authorization_code',
        code: params.get('code') ?? '',
        redirect_uri: this.deps.redirectUri,
        client_id: this.deps.clientId,
        code_verifier: pending.verifier,
      })
      if (body.reply?.status === 200) this.saveTokensFrom(body.reply.json, null)
      else this.setProblem('failed')
    }
    return true
  }

  // ---- playback

  async getPlayback(): Promise<Playback | null> {
    const reply = await this.api('GET', '/v1/me/player')
    if (reply.status === 204) return null
    if (reply.status < 200 || reply.status >= 300) throw errorFor(reply)
    return toPlayback(reply.json)
  }

  async playPlaylist(playlistId: string): Promise<void> {
    await this.command('PUT', '/v1/me/player/play', { context_uri: `spotify:playlist:${playlistId}` })
  }
  async resume(): Promise<void> {
    await this.command('PUT', '/v1/me/player/play')
  }
  async pause(): Promise<void> {
    await this.command('PUT', '/v1/me/player/pause')
  }
  async next(): Promise<void> {
    await this.command('POST', '/v1/me/player/next')
  }

  async previous(): Promise<void> {
    const reply = await this.api('POST', '/v1/me/player/previous')
    if (isOk(reply)) return
    // Nothing before the first track ("Restriction violated"): restart the track instead.
    const error = errorFor(reply)
    if (reply.status === 403 && error.kind !== 'premium-required') {
      await this.command('PUT', '/v1/me/player/seek?position_ms=0')
      return
    }
    throw error
  }

  // ---- plumbing

  /** Any 2xx is success: commands answer 204, or 200 with a body. */
  private async command(method: string, path: string, body?: unknown): Promise<void> {
    const reply = await this.api(method, path, body)
    if (!isOk(reply)) throw errorFor(reply)
  }

  /** One authorised API call; a 401 renews the token once and tries again. */
  private async api(method: string, path: string, body?: unknown): Promise<Reply> {
    let reply = await this.send(method, path, body, await this.accessToken(false))
    if (reply.status === 401) reply = await this.send(method, path, body, await this.accessToken(true))
    return reply
  }

  private async send(method: string, path: string, body: unknown, token: string): Promise<Reply> {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
    const init: RequestInit = { method, headers }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    return this.fetchReply(`${API}${path}`, init)
  }

  private async fetchReply(url: string, init: RequestInit): Promise<Reply> {
    try {
      const res = await this.deps.fetch(url, init)
      const text = await res.text()
      let json: unknown = null
      try {
        json = text ? JSON.parse(text) : null
      } catch {
        // not JSON: the status says enough
      }
      return { status: res.status, json }
    } catch {
      throw new SpotifyError('network')
    }
  }

  /** A token that is valid now: the saved one, or a renewed one when it is about to expire. */
  private async accessToken(forceRefresh: boolean): Promise<string> {
    const tokens = loadDocument(this.deps.storage).spotifyTokens
    if (!tokens) throw new SpotifyError('not-connected')
    if (!forceRefresh && tokens.expiresAt - this.deps.now() > REFRESH_MARGIN_MS) return tokens.accessToken
    this.refreshing ??= this.refresh(tokens.refreshToken).finally(() => {
      this.refreshing = null
    })
    return this.refreshing
  }

  /** Spotify refusing the refresh token means we are no longer connected; a network failure is not that. */
  private async refresh(refreshToken: string): Promise<string> {
    const { reply } = await this.tokenRequest({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.deps.clientId,
    })
    if (!reply || reply.status >= 500 || reply.status === 429) throw new SpotifyError('network')
    if (reply.status !== 200) {
      this.saveTokens(null)
      throw new SpotifyError('not-connected')
    }
    return this.saveTokensFrom(reply.json, refreshToken)
  }

  private async tokenRequest(params: Record<string, string>): Promise<{ reply: Reply | null }> {
    try {
      const reply = await this.fetchReply(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(params).toString(),
      })
      return { reply }
    } catch {
      return { reply: null }
    }
  }

  private saveTokensFrom(json: unknown, oldRefreshToken: string | null): string {
    const body = asRecord(json)
    const accessToken = String(body.access_token ?? '')
    this.saveTokens({
      accessToken,
      refreshToken: typeof body.refresh_token === 'string' ? body.refresh_token : (oldRefreshToken ?? ''),
      expiresAt: this.deps.now() + (Number(body.expires_in) || 3600) * 1000,
    })
    return accessToken
  }

  private saveTokens(tokens: { accessToken: string; refreshToken: string; expiresAt: number } | null): void {
    const before = this.status()
    updateDocument(this.deps.storage, { spotifyTokens: tokens })
    if (this.status() !== before) this.notify()
  }

  private setProblem(problem: ConnectProblem | null): void {
    if (problem === this.problem) return
    this.problem = problem
    this.notify()
  }

  private notify(): void {
    const status = this.status()
    this.listeners.forEach((l) => l(status))
  }
}

const isOk = (reply: Reply) => reply.status >= 200 && reply.status < 300

// ---------------------------------------------------------------- the real thing

const PENDING_KEY = 'car-dash-spotify-signin'

function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

/**
 * The installed app's Spotify service. If the page was opened from Spotify's
 * redirect it finishes the sign-in now and removes the query from the address,
 * so the app opens on page 1 as usual.
 */
export function createRealSpotify(storage: Storage): RealSpotify {
  const spotify = new RealSpotify({
    storage,
    fetch: (input, init) => fetch(input, init),
    now: () => Date.now(),
    clientId: SPOTIFY_CLIENT_ID,
    scopes: SPOTIFY_SCOPES,
    redirectUri: new URL(import.meta.env.BASE_URL, window.location.origin).href,
    navigate: (url) => window.location.assign(url),
    pending: {
      read: () => {
        try {
          const value = JSON.parse(window.localStorage.getItem(PENDING_KEY) ?? 'null')
          return value && typeof value.verifier === 'string' && typeof value.state === 'string' ? value : null
        } catch {
          return null
        }
      },
      write: (value) => window.localStorage.setItem(PENDING_KEY, JSON.stringify(value)),
      clear: () => window.localStorage.removeItem(PENDING_KEY),
    },
    randomString,
    sha256: (text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)),
  })
  const { search } = window.location
  if (/[?&](code|error)=/.test(search)) {
    window.history.replaceState(null, '', window.location.pathname + window.location.hash)
    void spotify.finishSignIn(search)
  }
  return spotify
}
