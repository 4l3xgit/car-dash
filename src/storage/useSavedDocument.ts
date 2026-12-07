import { useCallback, useState } from 'react'
import { useServices } from '../ServicesContext'
import { type SavedDocument, loadDocument, updateDocument } from './document'

type Patch = Partial<SavedDocument> | ((current: SavedDocument) => Partial<SavedDocument>)

/**
 * The saved settings document.
 *
 * `document` is what was saved when this hook last read or wrote it; other
 * hooks may have saved since. `update` is the only way to save: it re-reads
 * storage and applies the patch on top (read-modify-write), so it never
 * writes back a stale copy. Pass a function to build the patch from the
 * freshly read document.
 */
export function useSavedDocument(): { document: SavedDocument; update: (patch: Patch) => void } {
  const { storage } = useServices()
  const [document, setDocument] = useState(() => loadDocument(storage))
  const update = useCallback((patch: Patch) => setDocument(updateDocument(storage, patch)), [storage])
  return { document, update }
}
