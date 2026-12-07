import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useServices } from './ServicesContext'
import type { LocationFix } from './services/types'
import { useSavedDocument } from './storage/useSavedDocument'

export interface LocationState {
  /** The latest fix, or null before the first one (or while permission is denied). */
  fix: LocationFix | null
  /** The driver denied location permission. */
  denied: boolean
  /** The last heading any fix carried, kept while a fix has none. */
  lastHeading: number | null
}

export interface LocationContextValue extends LocationState {
  /**
   * The driver has been told why location is needed and agreed. Until then the
   * app does not watch the position, so no OS prompt appears out of the blue.
   */
  asked: boolean
  /** Start watching (the OS permission prompt follows) and remember that we asked. */
  allow: () => void
}

const LocationContext = createContext<LocationContextValue | null>(null)

/** Watches the position once for the whole app, so permission is asked once. */
export function LocationProvider({ children }: { children: ReactNode }) {
  const { location } = useServices()
  const { document, update } = useSavedDocument()
  const asked = document.locationAsked
  const [state, setState] = useState<LocationState>({ fix: null, denied: false, lastHeading: null })

  useEffect(() => {
    if (!asked) return
    return location.watch((event) => {
      if (event.type === 'denied') {
        setState({ fix: null, denied: true, lastHeading: null })
        return
      }
      const { fix } = event
      setState((prev) => ({
        fix,
        denied: false,
        lastHeading: fix.heading ?? prev.lastHeading,
      }))
    })
  }, [location, asked])

  const allow = useCallback(() => update({ locationAsked: true }), [update])

  // Save where we are for later use by weather and theme. Skip moves of about
  // 100 m or less, so storage isn't rewritten on every fix.
  const savedCell = useRef<string | null>(null)
  const { fix } = state
  useEffect(() => {
    if (!fix) return
    const cell = `${fix.lat.toFixed(3)},${fix.lng.toFixed(3)}`
    if (cell === savedCell.current) return
    savedCell.current = cell
    update({ lastPosition: { lat: fix.lat, lng: fix.lng } })
  }, [fix, update])

  const value = useMemo(() => ({ ...state, asked, allow }), [state, asked, allow])
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
}

export function useLocationState(): LocationContextValue {
  const state = useContext(LocationContext)
  if (!state) throw new Error('useLocationState must be used inside <LocationProvider>')
  return state
}
