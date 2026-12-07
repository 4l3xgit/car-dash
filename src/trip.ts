/** A fix faster than this (km/h) starts the trip timer. */
export const TRIP_START_KMH = 5

/** Whole minutes between two times, never negative. */
export function elapsedMinutes(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / 60_000))
}

/** "N min" under an hour, "Hh MMm" from an hour up. */
export function formatTrip(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}
