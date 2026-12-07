import { type ReactNode, useMemo } from 'react'
import { LocationProvider } from './LocationContext'
import { Pager } from './Pager'
import { ServicesProvider } from './ServicesContext'
import { SettingsProvider, useSettings } from './settings/SettingsProvider'
import { SettingsView } from './settings/SettingsView'
import { SETTINGS_SECTIONS, type SettingsSection } from './settings/sections'
import type { Services } from './services/types'
import { SavedDocumentProvider } from './storage/SavedDocumentProvider'
import { ThemeEffect } from './theme/ThemeEffect'
import { useKeepAwake } from './useKeepAwake'

function Shell() {
  useKeepAwake()
  const { isOpen } = useSettings()
  return (
    <>
      {/* The pager stays mounted under settings (keeps its page); it is just unreachable. */}
      <div className="pager-layer" inert={isOpen}>
        <Pager />
      </div>
      <SettingsView />
    </>
  )
}

export interface AppProps {
  services: Services
  /** Test seam: settings sections added after the built-in ones. */
  extraSections?: SettingsSection[]
  /** Test seam: extra UI rendered inside all providers, e.g. a button calling `useSettings().open(...)`. */
  inside?: ReactNode
}

export function App({ services, extraSections, inside }: AppProps) {
  const sections = useMemo(
    () => (extraSections ? [...SETTINGS_SECTIONS, ...extraSections] : SETTINGS_SECTIONS),
    [extraSections],
  )
  return (
    <ServicesProvider value={services}>
      <SavedDocumentProvider>
        <LocationProvider>
          <SettingsProvider sections={sections}>
            <ThemeEffect />
            <Shell />
            {inside}
          </SettingsProvider>
        </LocationProvider>
      </SavedDocumentProvider>
    </ServicesProvider>
  )
}
