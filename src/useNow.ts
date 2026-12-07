import { useEffect, useState } from 'react'
import { useServices } from './ServicesContext'

/** The current time (ms), refreshed every second from the Clock service. */
export function useNow(): number {
  const { clock } = useServices()
  const [now, setNow] = useState(() => clock.now())
  useEffect(() => {
    setNow(clock.now())
    return clock.every(1000, () => setNow(clock.now()))
  }, [clock])
  return now
}
