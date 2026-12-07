import type { Cancel, Clock } from '../../services/types'
import { inAct, inActAsync } from '../act'

interface Timer {
  id: number
  due: number
  every: number | null
  fn: () => void
}

/** Default start: Monday 7 Dec 2026, 08:30 local time (timezone-independent). */
export const DEFAULT_START = new Date(2026, 11, 7, 8, 30, 0).getTime()

export class FakeClock implements Clock {
  private time: number
  private timers: Timer[] = []
  private nextId = 1

  constructor(start: number = DEFAULT_START) {
    this.time = start
  }

  now(): number {
    return this.time
  }

  every(ms: number, fn: () => void): Cancel {
    return this.add(ms, ms, fn)
  }

  after(ms: number, fn: () => void): Cancel {
    return this.add(ms, null, fn)
  }

  // ---- driver helpers

  /** Move time forward, firing every timer that comes due, in order. */
  advance(ms: number): void {
    inAct(() => this.run(ms))
  }

  /**
   * Like `advance`, but inside async `act`: use it when a timer starts async
   * work (a fetch, a poll), so the promises it kicks off settle and render
   * before the test goes on. Await it.
   */
  async advanceAsync(ms: number): Promise<void> {
    await inActAsync(() => this.run(ms))
  }

  private run(ms: number): void {
    const target = this.time + ms
    for (;;) {
      const next = this.timers
        .filter((t) => t.due <= target)
        .sort((a, b) => a.due - b.due || a.id - b.id)[0]
      if (!next) break
      this.time = next.due
      if (next.every === null) this.timers = this.timers.filter((t) => t !== next)
      else next.due += next.every
      next.fn()
    }
    this.time = target
  }

  /** Number of timers currently scheduled (to check nothing leaks). */
  get pendingTimers(): number {
    return this.timers.length
  }

  private add(ms: number, every: number | null, fn: () => void): Cancel {
    const timer: Timer = { id: this.nextId++, due: this.time + ms, every, fn }
    this.timers.push(timer)
    return () => {
      this.timers = this.timers.filter((t) => t !== timer)
    }
  }
}
