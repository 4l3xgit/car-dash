import { type PlayerMode, usePlayer } from './PlayerProvider'

export type { PlayerMode }

/**
 * Which mode the player widget is in: the real player while Spotify is
 * connected and its last call worked, the playlist chooser otherwise (not
 * connected, a failed call, or Premium needed for controls).
 */
export function usePlayerMode(): PlayerMode {
  return usePlayer().mode
}
