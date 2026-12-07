import { type ReactNode, createContext, useContext, useEffect, useRef, useState } from 'react'
import { SPOTIFY_URL } from '../playlists'
import { useServices } from '../ServicesContext'
import { type Playback, SpotifyError, type SpotifyErrorKind } from '../services/types'
import { usePlaylists } from '../usePlaylists'
import { useVisible } from '../useVisible'
import { POLL_MS, POLL_SOON_MS, type PlaybackSync, progressAt } from './progress'
import { useSpotifyConnection } from './useSpotifyConnection'

export type PlayerMode = 'chooser' | 'player'

export interface PlayerValue {
  /**
   * 'player' once Spotify is connected and has answered, and it stays the player through network errors
   * (tunnels, dead zones). Not connected, a failed sign-in or Premium needed give the playlist chooser.
   */
  mode: PlayerMode
  /** What Spotify last reported; `playback` is null when nothing is playing. Null before the first answer. */
  sync: PlaybackSync | null
  /** Spotify refused a control because the account is not Premium. Cleared when the connection is dropped. */
  premiumRequired: boolean
  /** The last call failed for lack of network: what is shown is the last thing Spotify said. */
  offline: boolean
  togglePlay: () => void
  previous: () => void
  next: () => void
  /** Play the selected saved playlist (nothing is playing). */
  playSelected: () => void
}

const PlayerContext = createContext<PlayerValue | null>(null)

const kindOf = (error: unknown): SpotifyErrorKind => (error instanceof SpotifyError ? error.kind : 'network')

/**
 * Everything the real player needs, once for the whole app: polls Spotify
 * while it is connected and the app is on screen, runs the controls, and
 * decides the widget's mode from the outcome of the calls.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const { clock, spotify, opener } = useServices()
  const visible = useVisible()
  const { status } = useSpotifyConnection()
  const connected = status === 'connected'
  const { selected, open } = usePlaylists()

  const [sync, setSync] = useState<{ playback: Playback | null; at: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const [offline, setOffline] = useState(false)
  const [premiumRequired, setPremiumRequired] = useState(false)
  const pollSoon = useRef<(ms: number) => void>(() => {})

  // A dropped connection forgets everything learned from the old one.
  useEffect(() => {
    if (connected) return
    setSync(null)
    setFailed(false)
    setOffline(false)
    setPremiumRequired(false)
  }, [connected])

  const fail = (kind: SpotifyErrorKind) => {
    if (kind === 'premium-required') setPremiumRequired(true)
    else if (kind === 'network') setOffline(true)
    else setFailed(true)
  }
  const succeed = () => {
    setFailed(false)
    setOffline(false)
  }

  // Polling: at once when it starts (visible and connected), then every POLL_MS; none while hidden or blocked.
  useEffect(() => {
    if (!visible || !connected || premiumRequired) return
    let stopped = false
    let inFlight = false
    let nextDelay = POLL_MS
    let cancelTimer = () => {}

    const schedule = (ms: number) => {
      cancelTimer()
      cancelTimer = clock.after(ms, poll)
    }
    const poll = async () => {
      if (stopped || inFlight) return
      inFlight = true
      try {
        const playback = await spotify.getPlayback()
        if (stopped) return
        setSync({ playback, at: clock.now() })
        succeed()
      } catch (error) {
        if (!stopped) fail(kindOf(error))
      } finally {
        inFlight = false
        if (!stopped) {
          schedule(nextDelay)
          nextDelay = POLL_MS
        }
      }
    }

    pollSoon.current = (ms) => {
      if (inFlight) nextDelay = ms
      else schedule(ms)
    }
    void poll()
    return () => {
      stopped = true
      cancelTimer()
      pollSoon.current = () => {}
    }
  }, [visible, connected, premiumRequired, clock, spotify])

  /** Run a control. No active device opens the selected playlist in Spotify instead. */
  const control = async (send: () => Promise<void>, checkSoon: boolean, undo?: () => void) => {
    try {
      await send()
      succeed()
      if (checkSoon) pollSoon.current(POLL_SOON_MS)
    } catch (error) {
      const kind = kindOf(error)
      undo?.()
      if (kind === 'no-active-device') {
        if (selected) open(selected)
        else opener.open(SPOTIFY_URL)
      } else if (kind !== 'not-connected') fail(kind)
    }
  }

  const value: PlayerValue = {
    mode: connected && !premiumRequired && !failed && sync !== null ? 'player' : 'chooser',
    sync: sync && sync.playback ? { playback: sync.playback, at: sync.at } : null,
    premiumRequired,
    offline,
    togglePlay: () => {
      const playing = sync?.playback
      if (!playing) return
      // Flip the button at once and keep the bar where it is; the next poll confirms.
      const now = clock.now()
      const optimistic = { playback: { ...playing, isPlaying: !playing.isPlaying, progressMs: progressAt({ playback: playing, at: sync.at }, now) }, at: now }
      setSync(optimistic)
      // If the command fails, put things back (unless a poll has already said something newer).
      const undo = () => setSync((current) => (current === optimistic ? sync : current))
      void control(() => (playing.isPlaying ? spotify.pause() : spotify.resume()), false, undo)
    },
    previous: () => void control(() => spotify.previous(), true),
    next: () => void control(() => spotify.next(), true),
    playSelected: () => {
      if (selected) void control(() => spotify.playPlaylist(selected.id), true)
    },
  }
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer(): PlayerValue {
  const value = useContext(PlayerContext)
  if (!value) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return value
}
