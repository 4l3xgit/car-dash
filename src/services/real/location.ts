import type { Location } from '../types'

/** Geolocation `watchPosition`. Permission denial is reported; other errors are transient, so keep watching. */
export const realLocation: Location = {
  watch(listener) {
    if (!('geolocation' in navigator)) {
      listener({ type: 'denied' })
      return () => {}
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) =>
        listener({
          type: 'fix',
          fix: {
            lat: coords.latitude,
            lng: coords.longitude,
            speed: finiteOrNull(coords.speed),
            heading: finiteOrNull(coords.heading),
            accuracy: coords.accuracy,
          },
        }),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) listener({ type: 'denied' })
      },
      { enableHighAccuracy: true, maximumAge: 1000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  },
}

function finiteOrNull(value: number | null): number | null {
  return value !== null && Number.isFinite(value) ? value : null
}
