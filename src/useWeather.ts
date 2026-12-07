import { useEffect, useRef, useState } from 'react'
import { useLocationState } from './LocationContext'
import { useServices } from './ServicesContext'
import type { Forecast } from './services/types'
import { useSavedDocument } from './storage/useSavedDocument'
import { useVisible } from './useVisible'
import { REFRESH_MS } from './weather'

export interface WeatherState {
  /** Where weather comes from: no fix yet and nothing saved, or the driver said no. */
  position: 'ok' | 'unknown' | 'denied'
  /** The last good result (also from an earlier session), or null. */
  last: { fetchedAt: number; forecast: Forecast } | null
  /** The latest fetch failed, so `last` (if any) is out of date. */
  failed: boolean
}

/**
 * Keeps the forecast fresh: fetches when the app is on screen and has a
 * position, again 15 min after the last try, and at once when the app comes
 * back on screen with data older than that. Every good result is saved; a
 * failed fetch keeps the saved one.
 */
export function useWeather(): WeatherState {
  const { clock, weather } = useServices()
  const visible = useVisible()
  const { fix, denied } = useLocationState()
  const { document, update } = useSavedDocument()
  const last = document.lastWeather
  const saved = document.lastPosition
  const [failed, setFailed] = useState(false)

  const position = denied ? null : fix ? { lat: fix.lat, lng: fix.lng } : saved
  const hasPosition = position !== null

  // Latest values for the long-lived timer and fetch callbacks.
  const latest = useRef({ position, fetchedAt: last?.fetchedAt ?? 0 })
  latest.current = { position, fetchedAt: last?.fetchedAt ?? 0 }
  const lastAttempt = useRef(0)
  const inFlight = useRef(false)
  /** Plan the next fetch; set while the effect below is active. */
  const plan = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!visible || !hasPosition) return
    let cancelTimer = () => {}

    const fetchNow = () => {
      const where = latest.current.position
      if (!where || inFlight.current) return
      inFlight.current = true
      lastAttempt.current = clock.now()
      weather.forecast(where.lat, where.lng).then(
        (forecast) => {
          inFlight.current = false
          update({ lastWeather: { fetchedAt: clock.now(), forecast } })
          setFailed(false)
          plan.current?.()
        },
        () => {
          inFlight.current = false
          setFailed(true)
          plan.current?.()
        },
      )
    }

    const planNext = () => {
      cancelTimer()
      if (inFlight.current) return // its result plans the next one
      const due = Math.max(lastAttempt.current, latest.current.fetchedAt) + REFRESH_MS
      const wait = due - clock.now()
      if (wait <= 0) fetchNow()
      else cancelTimer = clock.after(wait, fetchNow)
    }

    plan.current = planNext
    planNext()
    return () => {
      plan.current = null
      cancelTimer()
    }
  }, [visible, hasPosition, clock, weather, update])

  return { position: denied ? 'denied' : hasPosition ? 'ok' : 'unknown', last, failed }
}
