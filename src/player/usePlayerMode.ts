export type PlayerMode = 'chooser'

/**
 * Which mode the player widget is in.
 *
 * TODO(#10): choose from the Spotify service status: 'player' when connected
 * and the last call succeeded, 'chooser' when not connected or after a
 * Premium-required error. Add the 'player' case to `PlayerWidget`. Until then
 * the widget is always the chooser, which never touches the Spotify service.
 */
export function usePlayerMode(): PlayerMode {
  return 'chooser'
}
