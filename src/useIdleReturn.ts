import { useEffect, useRef, useState } from 'react'
import { useServices } from './ServicesContext'

export const IDLE_RETURN_MS = 10_000

/**
 * While `page` is not the first one, call `goHome` after 10 s without a touch.
 * Returns `touch`: call it on every touch to restart the countdown.
 */
export function useIdleReturn(page: number, goHome: () => void): () => void {
  const { clock } = useServices()
  const [touches, setTouches] = useState(0)
  const home = useRef(goHome)
  home.current = goHome

  useEffect(() => {
    if (page === 0) return
    return clock.after(IDLE_RETURN_MS, () => home.current())
  }, [clock, page, touches])

  return () => setTouches((n) => n + 1)
}
