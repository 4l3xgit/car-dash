import type { Forecast } from './services/types'

const MIN = 60_000
const HOUR = 60 * MIN
const SLOT_MS = 15 * MIN

export const REFRESH_MS = 15 * MIN
/** Precipitation in a 15-minute slot (mm) that counts as rain. */
const RAIN_MM = 0.1

/** The next two whole hours after `now`. */
export function nextHours(forecast: Forecast, now: number) {
  return forecast.hourly.filter((h) => h.time > now).slice(0, 2)
}

/**
 * "Raining now", "Rain in N min" (rounded to 5 min) or null, from the 15-minute
 * precipitation over the next 2 hours.
 */
export function rainWarning(forecast: Forecast, now: number): string | null {
  const wet = forecast.minutely15.filter((s) => s.precipitationMm >= RAIN_MM)
  if (wet.some((s) => s.time <= now && now < s.time + SLOT_MS)) return 'Raining now'
  const first = wet.find((s) => s.time > now && s.time < now + 2 * HOUR)
  if (!first) return null
  const minutes = Math.max(5, Math.round((first.time - now) / MIN / 5) * 5)
  return `Rain in ${minutes} min`
}
