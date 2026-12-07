import type { ReactNode } from 'react'
import { DestinationsSection } from './DestinationsSection'
import { PlaylistsSection } from './PlaylistsSection'
import { SpotifySection } from './SpotifySection'
import { ThemeSection } from './ThemeSection'

/** One tab of the settings screen. */
export interface SettingsSection {
  /** Stable name, used to open settings at this section: `useSettings().open(id)`. */
  id: string
  /** Tab label. */
  title: string
  render: () => ReactNode
}

/**
 * The settings sections, in tab order. To add one (Destinations, Playlists,
 * Spotify): write its component and add one entry here. Nothing else changes.
 */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'theme', title: 'Theme', render: () => <ThemeSection /> },
  { id: 'destinations', title: 'Destinations', render: () => <DestinationsSection /> },
  { id: 'playlists', title: 'Playlists', render: () => <PlaylistsSection /> },
  { id: 'spotify', title: 'Spotify', render: () => <SpotifySection /> },
]
