import { useNow } from '../useNow'
import { useSavedDocument } from '../storage/useSavedDocument'
import { isDaylight } from './sun'

export type Look = 'day' | 'night'

/**
 * The look to show right now: the saved choice, or for Auto the sun at the
 * last known position (Day when there is none yet).
 */
export function useLook(): Look {
  const now = useNow()
  const { document } = useSavedDocument()
  if (document.theme !== 'auto') return document.theme
  const position = document.lastPosition
  if (!position) return 'day'
  return isDaylight(now, position.lat, position.lng) ? 'day' : 'night'
}
