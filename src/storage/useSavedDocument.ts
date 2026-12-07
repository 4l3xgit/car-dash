import { useContext } from 'react'
import { SavedDocumentContext, type SavedDocumentValue } from './SavedDocumentProvider'

/**
 * The saved settings document, shared by the whole app.
 *
 * `document` is the app's current copy; every `update` from any consumer
 * reaches every other consumer. `update` is the only way to save: it re-reads
 * storage and applies the patch on top (read-modify-write), so it never
 * writes back a stale copy. Pass a function to build the patch from the
 * freshly read document.
 */
export function useSavedDocument(): SavedDocumentValue {
  const value = useContext(SavedDocumentContext)
  if (!value) throw new Error('useSavedDocument must be used inside <SavedDocumentProvider>')
  return value
}
