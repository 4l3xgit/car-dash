import type { Forecast } from '../services/types'

const MIN = 60_000
const HOUR = 60 * MIN

export interface ForecastOptions {
  temperatureC?: number
  weatherCode?: number
  /** Temperature and weather code of the next whole hours (first = the next whole hour). */
  nextHours?: { temperatureC: number; weatherCode: number }[]
  /** Precipitation (mm) by start of slot, in minutes from `now`. Slots every 15 min, 0 mm unless listed. */
  precipitationAt?: Record<number, number>
}

/**
 * A forecast as Open-Meteo would return it for `now`: the current hour and
 * the next three whole hours, 15-minute slots from `now` for 3 hours.
 * Fields not given are dry and cloudy-ish.
 */
export function makeForecast(now: number, options: ForecastOptions = {}): Forecast {
  const { temperatureC = 14, weatherCode = 2, nextHours, precipitationAt = {} } = options
  const hourStart = Math.floor(now / HOUR) * HOUR
  const next = nextHours ?? [
    { temperatureC: temperatureC + 1, weatherCode },
    { temperatureC: temperatureC + 2, weatherCode },
    { temperatureC: temperatureC + 3, weatherCode },
  ]
  const offsets = new Set<number>([...Array.from({ length: 12 }, (_, i) => i * 15), ...Object.keys(precipitationAt).map(Number)])
  return {
    current: { temperatureC, weatherCode },
    hourly: [
      { time: hourStart, temperatureC, weatherCode, precipitationProbability: 0 },
      ...next.map((h, i) => ({ time: hourStart + (i + 1) * HOUR, ...h, precipitationProbability: 0 })),
    ],
    minutely15: [...offsets]
      .sort((a, b) => a - b)
      .map((m) => ({ time: now + m * MIN, precipitationMm: precipitationAt[m] ?? 0 })),
    sunrise: hourStart - 2 * HOUR,
    sunset: hourStart + 8 * HOUR,
  }
}
