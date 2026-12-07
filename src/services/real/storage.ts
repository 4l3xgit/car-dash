import type { Storage } from '../types'

const KEY = 'car-dash'

/** The saved settings document in localStorage. Storage being unavailable (private mode, quota) is not fatal. */
export const realStorage: Storage = {
  read() {
    try {
      return localStorage.getItem(KEY)
    } catch {
      return null
    }
  },
  write(raw) {
    try {
      localStorage.setItem(KEY, raw)
    } catch {
      // Nothing useful to do; the app keeps working without persistence.
    }
  },
}
