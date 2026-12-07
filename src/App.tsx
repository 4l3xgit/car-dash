import { LocationProvider } from './LocationContext'
import { Pager } from './Pager'
import { ServicesProvider } from './ServicesContext'
import { SettingsProvider, useSettings } from './settings/SettingsProvider'
import { SettingsView } from './settings/SettingsView'
import { SETTINGS_SECTIONS } from './settings/sections'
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
}

export function App({ services }: AppProps) {
  return (
    <ServicesProvider value={services}>
      <SavedDocumentProvider>
        <LocationProvider>
          <SettingsProvider sections={SETTINGS_SECTIONS}>
            <ThemeEffect />
            <Shell />
          </SettingsProvider>
        </LocationProvider>
      </SavedDocumentProvider>
    </ServicesProvider>
  )
}
