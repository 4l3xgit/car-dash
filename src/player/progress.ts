import type { Playback } from '../services/types'

/** Polls come about this often while the app is on screen. */
export const POLL_MS = 5000

/** After a track change or a new playlist, look again sooner than the usual poll. */
export const POLL_SOON_MS = 800

/** What the last poll said, and when (Clock time) it said it. */
export interface PlaybackSync {
  playback: Playback
  at: number
}

/** Position in the track now: the polled position, moved on locally while playing, never past the end. */
export function progressAt(sync: PlaybackSync, now: number): number {
  const { progressMs, durationMs, isPlaying } = sync.playback
  const elapsed = isPlaying ? Math.max(0, now - sync.at) : 0
  return Math.max(0, Math.min(durationMs, progressMs + elapsed))
}

/** `m:ss` for a position in ms. */
export function formatTrackTime(ms: number): string {
  const total = Math.floor(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
