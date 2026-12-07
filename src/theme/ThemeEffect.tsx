import { useEffect } from 'react'
import { useLook } from './useLook'

/**
 * Puts the current look on the page as `data-theme="day" | "night"` on <html>;
 * the stylesheet dims everything for night. Renders nothing, so the once-a-second
 * clock tick only re-renders this.
 */
export function ThemeEffect() {
  const look = useLook()
  useEffect(() => {
    document.documentElement.dataset.theme = look
    return () => {
      delete document.documentElement.dataset.theme
    }
  }, [look])
  return null
}
