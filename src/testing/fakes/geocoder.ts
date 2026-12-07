import type { GeocodeCandidate, Geocoder } from '../../services/types'
import { PendingCalls } from './deferred'

/** Calls to `search` wait until the test calls `resolveNext(candidates)` / `rejectNext()`. */
export class FakeGeocoder extends PendingCalls<[query: string], GeocodeCandidate[]> implements Geocoder {
  search(query: string): Promise<GeocodeCandidate[]> {
    return this.call(query)
  }
}
