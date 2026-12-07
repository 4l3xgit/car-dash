import type { Forecast, Weather } from '../../services/types'
import { PendingCalls } from './deferred'

/** Calls to `forecast` wait until the test calls `resolveNext(forecast)` / `rejectNext()`. */
export class FakeWeather extends PendingCalls<[lat: number, lng: number], Forecast> implements Weather {
  forecast(lat: number, lng: number): Promise<Forecast> {
    return this.call(lat, lng)
  }
}
