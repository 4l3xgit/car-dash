import type { Screen } from '../types'

/** Page visibility and the Screen Wake Lock API. Where Wake Lock is missing or refused, nothing happens. */
export const realScreen: Screen = {
  isVisible: () => document.visibilityState === 'visible',
  onVisibilityChange(listener) {
    const onChange = () => listener(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  },
  acquireWakeLock() {
    let released = false
    let sentinel: WakeLockSentinel | null = null
    try {
      navigator.wakeLock
        ?.request('screen')
        .then((lock) => {
          if (released) lock.release().catch(() => {})
          else sentinel = lock
        })
        .catch(() => {})
    } catch {
      // Unsupported or refused: stay quiet.
    }
    return () => {
      released = true
      sentinel?.release().catch(() => {})
    }
  },
}
