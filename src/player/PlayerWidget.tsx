import { PlaylistChooser } from './PlaylistChooser'
import { RealPlayer } from './RealPlayer'
import { usePlayerMode } from './usePlayerMode'

/**
 * The player widget on page 1, below the weather. It has two modes:
 * the playlist chooser (no Spotify connection needed) and the real player.
 */
export function PlayerWidget() {
  const mode = usePlayerMode()
  switch (mode) {
    case 'chooser':
      return <PlaylistChooser />
    case 'player':
      return <RealPlayer />
  }
}
