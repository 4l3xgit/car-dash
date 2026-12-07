import { useEffect, useState } from 'react'
import { useServices } from './ServicesContext'

/**
 * Is the app on screen? Updates when it goes off or on screen (app switch,
 * phone lock). Later features (weather refresh, Spotify polling) use this to
 * refresh when it turns true and to pause work while it is false.
 */
export function useVisible(): boolean {
  const { screen } = useServices()
  const [visible, setVisible] = useState(() => screen.isVisible())
  useEffect(() => {
    setVisible(screen.isVisible())
    return screen.onVisibilityChange(setVisible)
  }, [screen])
  return visible
}
