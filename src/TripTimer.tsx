import { useEffect, useRef } from 'react'
import { useLocationState } from './LocationContext'
import { useServices } from './ServicesContext'
import { useSavedDocument } from './storage/useSavedDocument'
import { TRIP_START_KMH, elapsedMinutes, formatTrip } from './trip'
import { useNow } from './useNow'

/**
 * Trip time since the first movement, with Reset. The state is saved in the
 * document, so it survives reloads and app switches.
 */
export function TripTimer() {
  const { clock } = useServices()
  const { fix } = useLocationState()
  const { document, update } = useSavedDocument()
  const now = useNow()
  const { trip } = document

  // Start on a moving fix. Only a new fix can start it: after Reset, the
  // fix that was already there doesn't count.
  const waiting = useRef(trip.state === 'waiting')
  waiting.current = trip.state === 'waiting'
  useEffect(() => {
    if (!fix || fix.speed === null || fix.speed * 3.6 <= TRIP_START_KMH) return
    if (!waiting.current) return
    update((current) =>
      current.trip.state === 'waiting' ? { trip: { state: 'running', startedAt: clock.now() } } : {},
    )
  }, [fix, clock, update])

  const minutes = trip.state === 'running' ? elapsedMinutes(trip.startedAt, now) : 0

  return (
    <div className="trip">
      <div className="lbl">Trip</div>
      <div className="trip-row">
        <div className="num trip-time" role="group" aria-label="Trip time">
          {formatTrip(minutes)}
        </div>
        <button type="button" className="reset" onClick={() => update({ trip: { state: 'waiting' } })}>
          Reset
        </button>
      </div>
    </div>
  )
}
