import type { Cancel, ConnectProblem, Playback, Spotify, SpotifyErrorKind, SpotifyStatus } from '../../services/types'
import { SpotifyError } from '../../services/types'
import { inActAsync } from '../act'

/**
 * In-memory Spotify. Every command resolves immediately (or fails with the
 * error queued by `failNext`) and is recorded in `calls`.
 */
export class FakeSpotify implements Spotify {
  /** Every command received, e.g. `['playPlaylist', '37i9dQ']`, `['next']`. */
  readonly calls: string[][] = []
  private current: SpotifyStatus
  private playback: Playback | null = null
  private problem: ConnectProblem | null = null
  private failures: SpotifyErrorKind[] = []
  private listeners = new Set<(status: SpotifyStatus) => void>()

  constructor(status: SpotifyStatus = 'disconnected') {
    this.current = status
  }

  status(): SpotifyStatus {
    return this.current
  }

  onStatusChange(listener: (status: SpotifyStatus) => void): Cancel {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  connectProblem(): ConnectProblem | null {
    return this.problem
  }

  async connect(): Promise<void> {
    this.record('connect')
    this.problem = null
    this.setStatus('connected')
  }

  async disconnect(): Promise<void> {
    this.record('disconnect')
    this.problem = null
    this.setStatus('disconnected')
  }

  async getPlayback(): Promise<Playback | null> {
    this.record('getPlayback')
    return this.playback
  }

  async playPlaylist(playlistId: string): Promise<void> {
    this.record('playPlaylist', playlistId)
  }
  async resume(): Promise<void> {
    this.record('resume')
  }
  async pause(): Promise<void> {
    this.record('pause')
  }
  async next(): Promise<void> {
    this.record('next')
  }
  async previous(): Promise<void> {
    this.record('previous')
  }

  // ---- driver helpers

  /** Change the connection status as if the driver connected/disconnected (or a refresh failed). */
  async setConnection(status: SpotifyStatus): Promise<void> {
    await inActAsync(() => this.setStatus(status))
  }

  /** Pretend a sign-in came back from Spotify but could not be finished. */
  async setConnectProblem(problem: ConnectProblem | null): Promise<void> {
    await inActAsync(() => {
      this.problem = problem
      this.listeners.forEach((l) => l(this.current))
    })
  }

  /** What `getPlayback` reports from now on. */
  setPlayback(playback: Playback | null): void {
    this.playback = playback
  }

  /** The next Spotify command or playback read fails with this error. */
  failNext(kind: SpotifyErrorKind): void {
    this.failures.push(kind)
  }

  /** Arguments of each call to a method, e.g. `commands('playPlaylist')` gives `[['abc']]`. */
  commands(name: string): string[][] {
    return this.calls.filter(([n]) => n === name).map(([, ...args]) => args)
  }

  private record(...call: string[]): void {
    this.calls.push(call)
    const failure = this.failures.shift()
    if (failure) throw new SpotifyError(failure)
  }

  private setStatus(status: SpotifyStatus): void {
    if (status === this.current) return
    this.current = status
    this.listeners.forEach((l) => l(status))
  }
}
