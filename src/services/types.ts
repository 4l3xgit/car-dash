/**
 * The Services seam: the app's only boundary with the outside world.
 *
 * `App` receives one `Services` object. Nothing under `src/` (except
 * `src/services/real/` and `src/main.tsx`) may touch `Date`, `setTimeout`,
 * `navigator`, `fetch`, `localStorage`, `window.open` etc. directly.
 *
 * Adapters stay thin and logic-free. Real ones live in `src/services/real/`,
 * in-memory fakes (with driver helpers) in `src/testing/fakes/`.
 */

// ---------------------------------------------------------------- Clock

export type Cancel = () => void

export interface Clock {
  /** Current time, ms since epoch. */
  now(): number
  /** Call `fn` every `ms` until cancelled. */
  every(ms: number, fn: () => void): Cancel
  /** Call `fn` once after `ms` unless cancelled. */
  after(ms: number, fn: () => void): Cancel
}

// ------------------------------------------------------------- Location

export interface LocationFix {
  lat: number
  lng: number
  /** m/s, or null when the device has no speed. */
  speed: number | null
  /** Degrees clockwise from north, or null when unknown. */
  heading: number | null
  /** Metres. */
  accuracy: number
}

export type LocationEvent = { type: 'fix'; fix: LocationFix } | { type: 'denied' }

export interface Location {
  /** Start watching the position. Returns a stop function. */
  watch(listener: (event: LocationEvent) => void): Cancel
}

// -------------------------------------------------------------- Weather

export interface Forecast {
  current: { temperatureC: number; weatherCode: number }
  hourly: { time: number; temperatureC: number; weatherCode: number; precipitationProbability: number }[]
  /** Precipitation in mm per 15-minute slot. `time` is the slot START (not its end), ms since epoch. */
  minutely15: { time: number; precipitationMm: number }[]
  /** Today's sunrise and sunset, ms since epoch. */
  sunrise: number
  sunset: number
}

export interface Weather {
  forecast(lat: number, lng: number): Promise<Forecast>
}

// ------------------------------------------------------------- Geocoder

export interface GeocodeCandidate {
  label: string
  lat: number
  lng: number
}

export interface Geocoder {
  /** Search on submit only. The real adapter limits itself to 1 request/second. */
  search(query: string): Promise<GeocodeCandidate[]>
}

// -------------------------------------------------------------- Spotify

export type SpotifyErrorKind = 'not-connected' | 'premium-required' | 'no-active-device' | 'network'

export class SpotifyError extends Error {
  readonly kind: SpotifyErrorKind
  constructor(kind: SpotifyErrorKind) {
    super(`Spotify: ${kind}`)
    this.name = 'SpotifyError'
    this.kind = kind
  }
}

export interface Playback {
  track: string
  artist: string
  artUrl: string | null
  isPlaying: boolean
  /** Position in the track when Spotify answered, ms. */
  progressMs: number
  /** Track length, ms. */
  durationMs: number
}

export type SpotifyStatus = 'connected' | 'disconnected'

/**
 * Why a Connect did not finish. `no-verifier` means the page came back from
 * Spotify but the sign-in started elsewhere (e.g. the installed iOS app and
 * the in-app browser sheet do not share storage).
 */
export type ConnectProblem = 'no-verifier' | 'state-mismatch' | 'denied' | 'failed'

export interface Spotify {
  status(): SpotifyStatus
  /** Notified when the status changes (connect, disconnect, failed token refresh) or `connectProblem` changes. */
  onStatusChange(listener: (status: SpotifyStatus) => void): Cancel
  /** Why the last Connect did not finish, or null. Cleared by the next `connect` and by `disconnect`. */
  connectProblem(): ConnectProblem | null
  /**
   * OAuth Authorization Code with PKCE. The real adapter leaves the page for
   * Spotify; the app finishes the sign-in when Spotify sends the browser back
   * (the adapter does that itself at start-up and reports through `status` /
   * `connectProblem`).
   */
  connect(): Promise<void>
  disconnect(): Promise<void>
  /** `null` when nothing is playing. Rejects with `SpotifyError`. */
  getPlayback(): Promise<Playback | null>
  playPlaylist(playlistId: string): Promise<void>
  resume(): Promise<void>
  pause(): Promise<void>
  next(): Promise<void>
  previous(): Promise<void>
}

// -------------------------------------------------------------- Storage

export interface Storage {
  /** The raw saved settings document, or null if nothing was saved yet. */
  read(): string | null
  write(raw: string): void
}

// --------------------------------------------------------------- Opener

export interface Opener {
  /** Open an external URL (Waze or Spotify links). */
  open(url: string): void
}

// --------------------------------------------------------------- Screen

export interface Screen {
  /** Is the page currently on screen? */
  isVisible(): boolean
  /** Notified when the page goes off or on screen. */
  onVisibilityChange(listener: (visible: boolean) => void): Cancel
  /**
   * Ask the browser to keep the screen awake (Wake Lock). The browser drops
   * the lock by itself when the page goes off screen, so the app asks again
   * each time it becomes visible. Cancel releases it. Silently does nothing
   * where Wake Lock is unsupported or refused.
   */
  acquireWakeLock(): Cancel
}

// ------------------------------------------------------------- Services

export interface Services {
  clock: Clock
  location: Location
  weather: Weather
  geocoder: Geocoder
  spotify: Spotify
  storage: Storage
  opener: Opener
  screen: Screen
}
