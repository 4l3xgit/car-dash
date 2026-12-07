import { inActAsync } from '../act'

/**
 * A fake request/response endpoint: every call waits until the test resolves
 * or rejects it (oldest first). Used by the Weather and Geocoder fakes.
 */
export class PendingCalls<Args extends unknown[], Result> {
  /** Arguments of every call made so far, in order. */
  readonly calls: Args[] = []
  private pending: { resolve: (r: Result) => void; reject: (e: unknown) => void }[] = []

  protected call(...args: Args): Promise<Result> {
    this.calls.push(args)
    return new Promise<Result>((resolve, reject) => this.pending.push({ resolve, reject }))
  }

  get pendingCount(): number {
    return this.pending.length
  }

  async resolveNext(result: Result): Promise<void> {
    const p = this.take()
    await inActAsync(() => p.resolve(result))
  }

  async rejectNext(error: unknown = new Error('network')): Promise<void> {
    const p = this.take()
    await inActAsync(() => p.reject(error))
  }

  private take() {
    const p = this.pending.shift()
    if (!p) throw new Error('No pending call to settle')
    return p
  }
}
