import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { SettingsSection } from './sections'

export interface SettingsValue {
  isOpen: boolean
  /** Id of the section showing (the first one if none was asked for). */
  sectionId: string
  sections: SettingsSection[]
  /** Open settings, optionally straight at a section id. An unknown id shows the first section. */
  open: (sectionId?: string) => void
  close: () => void
  /** Switch section while settings is open. */
  showSection: (sectionId: string) => void
}

const SettingsContext = createContext<SettingsValue | null>(null)

/** Whether the full-screen settings view is open, and at which section. */
export function SettingsProvider({ sections, children }: { sections: SettingsSection[]; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const [requested, setRequested] = useState<string | null>(null)

  const open = useCallback((id?: string) => {
    setRequested(id ?? null)
    setOpen(true)
  }, [])
  const close = useCallback(() => setOpen(false), [])

  const sectionId = sections.find((s) => s.id === requested)?.id ?? sections[0]?.id ?? ''
  const value = useMemo<SettingsValue>(
    () => ({ isOpen, sectionId, sections, open, close, showSection: setRequested }),
    [isOpen, sectionId, sections, open, close],
  )
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsValue {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside <SettingsProvider>')
  return value
}
