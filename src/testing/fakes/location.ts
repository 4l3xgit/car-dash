import type { Cancel, Location, LocationEvent, LocationFix } from '../../services/types'
import { inAct } from '../act'

export class FakeLocation implements Location {
  private listeners = new Set<(event: LocationEvent) => void>()

  /** How many times the app started watching (each real start could trigger a permission prompt). */
  watchCalls = 0

  watch(listener: (event: LocationEvent) => void): Cancel {
    this.watchCalls += 1
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  // ---- driver helpers

  /** Push a position fix. Unspecified fields: Hull-ish coords, no speed, no heading. */
  emitFix(fix: Partial<LocationFix> = {}): void {
    this.emit({ type: 'fix', fix: { lat: 53.74, lng: -0.33, speed: null, heading: null, accuracy: 5, ...fix } })
  }

  /** The driver denied location permission. */
  deny(): void {
    this.emit({ type: 'denied' })
  }

  get watching(): boolean {
    return this.listeners.size > 0
  }

  private emit(event: LocationEvent): void {
    inAct(() => this.listeners.forEach((l) => l(event)))
  }
}
