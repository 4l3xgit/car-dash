import { SpotifyIcon } from '../BrandIcons'
import { PlaylistCover } from '../PlaylistCover'
import { SPOTIFY_URL } from '../playlists'
import { useServices } from '../ServicesContext'
import { useSettings } from '../settings/SettingsProvider'
import { usePlaylists } from '../usePlaylists'

export function MusicPage() {
  const { opener } = useServices()
  const settings = useSettings()
  const { playlists, open } = usePlaylists()
  return (
    <div className="launch-page">
      <header className="page-head">
        <h1>Music</h1>
        <div className="page-actions">
          <button type="button" className="spot-button" onClick={() => opener.open(SPOTIFY_URL)}>
            <SpotifyIcon />
            Open Spotify
          </button>
          <button type="button" onClick={() => settings.open('playlists')}>
            Edit playlists
          </button>
        </div>
      </header>
      {playlists.length === 0 ? (
        <p className="lbl music-empty">No playlists yet. Add one with Edit playlists.</p>
      ) : (
        <ul className="playlist-grid" aria-label="Playlists">
          {playlists.map((p) => (
            <li key={p.id}>
              <button type="button" className="playlist-button" onClick={() => open(p)}>
                <PlaylistCover id={p.id} />
                <span className="playlist-button-name">{p.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
