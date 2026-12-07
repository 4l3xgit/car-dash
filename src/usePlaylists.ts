import { useServices } from './ServicesContext'
import { playlistUrl } from './playlists'
import type { SavedPlaylist } from './storage/document'
import { useSavedDocument } from './storage/useSavedDocument'

export interface PlaylistsState {
  playlists: SavedPlaylist[]
  /** The playlist the widget shows: the saved choice, else the first one. `null` with no playlists. */
  selected: SavedPlaylist | null
  /** Move the selection by one with wrap-around, and save it. */
  step: (by: -1 | 1) => void
  /** Open a playlist in Spotify (through the opener, never the Spotify service). */
  open: (playlist: SavedPlaylist) => void
}

/** The saved playlists and which one is selected. Shared by the Music page and the player widget. */
export function usePlaylists(): PlaylistsState {
  const { opener } = useServices()
  const { document, update } = useSavedDocument()
  const { playlists } = document
  const selected = playlists.find((p) => p.id === document.selectedPlaylistId) ?? playlists[0] ?? null

  const step = (by: -1 | 1) =>
    update((current) => {
      const list = current.playlists
      if (list.length === 0) return {}
      const from = Math.max(
        0,
        list.findIndex((p) => p.id === current.selectedPlaylistId),
      )
      return { selectedPlaylistId: list[(from + by + list.length) % list.length]?.id ?? null }
    })

  return { playlists, selected, step, open: (p) => opener.open(playlistUrl(p.id)) }
}
