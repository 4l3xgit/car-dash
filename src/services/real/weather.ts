import type { Forecast, Weather } from '../types'

/**
 * Open-Meteo forecast (free, no key). Times come as unix seconds (UTC), so
 * no timezone handling is needed; `timezone=auto` is only required for `daily`.
 * `forecast_hours` counts from the current hour, `forecast_minutely_15` from the current 15-minute step.
 */
const SLOT_MS = 15 * 60_000
const URL = 'https://api.open-meteo.com/v1/forecast'

interface OpenMeteoResponse {
  current: { temperature_2m: number; weather_code: number }
  hourly: { time: number[]; temperature_2m: number[]; weather_code: number[]; precipitation_probability: number[] }
  minutely_15: { time: number[]; precipitation: number[] }
  daily: { sunrise: number[]; sunset: number[] }
}

export const realWeather: Weather = {
  async forecast(lat, lng): Promise<Forecast> {
    const query = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      current: 'temperature_2m,weather_code',
      hourly: 'temperature_2m,weather_code,precipitation_probability',
      minutely_15: 'precipitation',
      daily: 'sunrise,sunset',
      timezone: 'auto',
      timeformat: 'unixtime',
      forecast_days: '1',
      forecast_hours: '4',
      forecast_minutely_15: '12',
    })
    const response = await fetch(`${URL}?${query}`)
    if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`)
    const data = (await response.json()) as OpenMeteoResponse
    return {
      current: { temperatureC: data.current.temperature_2m, weatherCode: data.current.weather_code },
      hourly: data.hourly.time.map((t, i) => ({
        time: t * 1000,
        temperatureC: data.hourly.temperature_2m[i]!,
        weatherCode: data.hourly.weather_code[i]!,
        precipitationProbability: data.hourly.precipitation_probability[i]!,
      })),
      // minutely_15 precipitation is the sum over the PRECEDING 15 minutes, so
      // Open-Meteo's timestamp is the slot's end. `Forecast` wants the slot start.
      minutely15: data.minutely_15.time.map((t, i) => ({
        time: t * 1000 - SLOT_MS,
        precipitationMm: data.minutely_15.precipitation[i] ?? 0,
      })),
      sunrise: data.daily.sunrise[0]! * 1000,
      sunset: data.daily.sunset[0]! * 1000,
    }
  },
}
