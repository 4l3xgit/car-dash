import type { Clock, GeocodeCandidate, Geocoder } from './services/types'

/** Nominatim's usage policy: at most 1 request per second. */
export const GEOCODE_MIN_GAP_MS = 1000

type Search = (query: string) => Promise<GeocodeCandidate[]>

const throttles = new WeakMap<Geocoder, Search>()

/**
 * Searches through `geocoder`, never starting two searches less than 1 s
 * apart: a search that comes too soon waits (on the app clock) for its turn.
 * One throttle per geocoder, so it holds across the settings screen being
 * closed and reopened.
 */
export function throttledSearch(geocoder: Geocoder, clock: Clock): Search {
  let search = throttles.get(geocoder)
  if (!search) {
    let nextFreeAt = 0
    search = (query) => {
      const now = clock.now()
      const wait = Math.max(0, nextFreeAt - now)
      nextFreeAt = now + wait + GEOCODE_MIN_GAP_MS
      if (wait === 0) return geocoder.search(query)
      return new Promise<GeocodeCandidate[]>((resolve, reject) => {
        clock.after(wait, () => geocoder.search(query).then(resolve, reject))
      })
    }
    throttles.set(geocoder, search)
  }
  return search
}
