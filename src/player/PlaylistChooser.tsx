import { useServices } from '../ServicesContext'
import { PlaylistCover } from '../PlaylistCover'
import { SPOTIFY_URL } from '../playlists'
import { usePlaylists } from '../usePlaylists'
import { NextIcon, PlayIcon, PreviousIcon } from './icons'

/**
 * Flip through the saved playlists; play starts the one shown. Without a Spotify
 * connection play opens it in Spotify; the real player passes `onPlay` for when
 * Spotify is connected but nothing is playing.
 */
export function PlaylistChooser({ onPlay }: { onPlay?: () => void } = {}) {
  const { opener } = useServices()
  const { selected, step, open } = usePlaylists()

  if (!selected) {
    return (
      <section className="tile player" aria-label="Player">
        <p className="player-empty">Add a playlist in settings</p>
        <button type="button" className="spot-button" onClick={() => opener.open(SPOTIFY_URL)}>
          Open Spotify
        </button>
      </section>
    )
  }

  return (
    <section className="tile player" aria-label="Player">
      <div className="player-now">
        <PlaylistCover id={selected.id} label={`Cover of ${selected.name}`} />
        <div className="player-name">{selected.name}</div>
      </div>
      <div className="player-controls">
        <button type="button" aria-label="Previous playlist" onClick={() => step(-1)}>
          <PreviousIcon />
        </button>
        <button type="button" className="spot-button" aria-label="Play" onClick={() => (onPlay ? onPlay() : open(selected))}>
          <PlayIcon />
        </button>
        <button type="button" aria-label="Next playlist" onClick={() => step(1)}>
          <NextIcon />
        </button>
      </div>
    </section>
  )
}
