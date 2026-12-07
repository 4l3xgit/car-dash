import { useNow } from '../useNow'
import { NextIcon, PauseIcon, PlayIcon, PreviousIcon } from './icons'
import { PlaylistChooser } from './PlaylistChooser'
import { usePlayer } from './PlayerProvider'
import { formatTrackTime, progressAt } from './progress'

/** Player widget while Spotify is connected and working: what is playing, and the controls. */
export function RealPlayer() {
  const { sync, offline, togglePlay, previous, next, playSelected } = usePlayer()
  const now = useNow()

  // Nothing is playing: pick a saved playlist and start it through Spotify.
  if (!sync) return <PlaylistChooser onPlay={playSelected} />

  const { playback } = sync
  const progress = progressAt(sync, now)
  const fraction = playback.durationMs > 0 ? progress / playback.durationMs : 0

  return (
    <section className="tile player" aria-label="Player">
      <div className="player-now">
        {playback.artUrl ? (
          <img className="cover" src={playback.artUrl} alt="Album art" />
        ) : (
          <div className="cover cover-blank" aria-hidden="true" />
        )}
        <div className="player-text">
          <div className="player-name">{playback.track}</div>
          <div className="player-artist">{playback.artist}</div>
        </div>
      </div>
      <div className="player-progress-row">
        <div
          className="player-progress"
          role="progressbar"
          aria-label="Track progress"
          aria-valuemin={0}
          aria-valuemax={Math.floor(playback.durationMs / 1000)}
          aria-valuenow={Math.floor(progress / 1000)}
          aria-valuetext={`${formatTrackTime(progress)} of ${formatTrackTime(playback.durationMs)}`}
        >
          <div className="player-progress-fill" style={{ width: `${Math.round(fraction * 1000) / 10}%` }} />
        </div>
        {offline && <div className="player-offline">Offline</div>}
      </div>
      <div className="player-controls">
        <button type="button" aria-label="Previous track" onClick={previous}>
          <PreviousIcon />
        </button>
        <button
          type="button"
          className="spot-button"
          aria-label={playback.isPlaying ? 'Pause' : 'Play'}
          onClick={togglePlay}
        >
          {playback.isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" aria-label="Next track" onClick={next}>
          <NextIcon />
        </button>
      </div>
    </section>
  )
}
