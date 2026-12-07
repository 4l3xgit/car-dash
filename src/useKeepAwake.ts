import { useEffect } from 'react'
import { useServices } from './ServicesContext'
import { useVisible } from './useVisible'

/** Hold a wake lock while the app is visible; ask again each time it becomes visible. */
export function useKeepAwake(): void {
  const { screen } = useServices()
  const visible = useVisible()
  useEffect(() => {
    if (!visible) return
    return screen.acquireWakeLock()
  }, [screen, visible])
}
