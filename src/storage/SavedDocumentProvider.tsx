import { type ReactNode, createContext, useCallback, useMemo, useState } from 'react'
import { useServices } from '../ServicesContext'
import { type SavedDocument, loadDocument, updateDocument } from './document'

export type DocumentPatch = Partial<SavedDocument> | ((current: SavedDocument) => Partial<SavedDocument>)

export interface SavedDocumentValue {
  document: SavedDocument
  update: (patch: DocumentPatch) => void
}

export const SavedDocumentContext = createContext<SavedDocumentValue | null>(null)

/**
 * Holds the one in-memory copy of the saved document for the whole app, so
 * every consumer sees every save. `update` re-reads storage and applies the
 * patch on top (read-modify-write), then publishes the result.
 */
export function SavedDocumentProvider({ children }: { children: ReactNode }) {
  const { storage } = useServices()
  const [document, setDocument] = useState(() => loadDocument(storage))
  const update = useCallback((patch: DocumentPatch) => setDocument(updateDocument(storage, patch)), [storage])
  const value = useMemo(() => ({ document, update }), [document, update])
  return <SavedDocumentContext.Provider value={value}>{children}</SavedDocumentContext.Provider>
}
