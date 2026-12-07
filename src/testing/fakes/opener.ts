import type { Opener } from '../../services/types'

export class FakeOpener implements Opener {
  /** Every URL the app asked to open, in order. */
  readonly opened: string[] = []

  open(url: string): void {
    this.opened.push(url)
  }

  get lastOpened(): string | undefined {
    return this.opened[this.opened.length - 1]
  }
}
