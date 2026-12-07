import type { Geocoder, Location, Opener, Screen, Spotify, Weather } from '../types'

/**
 * Placeholders for adapters that later tickets implement. Each is safe to
 * run (the app doesn't crash) but does nothing useful yet. To implement one:
 * move it into its own file in this folder, and wire it in `index.ts`.
 */

const notImplemented = (what: string) => Promise.reject(new Error(`${what}: not implemented yet`))

export const stubLocation: Location = {
  watch: () => () => {},
}

export const stubWeather: Weather = {
  forecast: () => notImplemented('Weather'),
}

export const stubGeocoder: Geocoder = {
  search: () => notImplemented('Geocoder'),
}

export const stubSpotify: Spotify = {
  status: () => 'disconnected',
  onStatusChange: () => () => {},
  connect: () => notImplemented('Spotify'),
  disconnect: () => Promise.resolve(),
  getPlayback: () => notImplemented('Spotify'),
  playPlaylist: () => notImplemented('Spotify'),
  resume: () => notImplemented('Spotify'),
  pause: () => notImplemented('Spotify'),
  next: () => notImplemented('Spotify'),
  previous: () => notImplemented('Spotify'),
}

export const stubOpener: Opener = {
  open: () => {},
}

export const stubScreen: Screen = {
  isVisible: () => true,
  onVisibilityChange: () => () => {},
  keepAwake: () => () => {},
}
