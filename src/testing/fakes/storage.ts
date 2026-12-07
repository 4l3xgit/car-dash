import type { Storage } from '../../services/types'
import { type SavedDocument, defaultDocument, parseDocument } from '../../storage/document'

export class FakeStorage implements Storage {
  /** The raw stored string (null = nothing saved). */
  raw: string | null = null
  writes = 0

  read(): string | null {
    return this.raw
  }

  write(raw: string): void {
    this.raw = raw
    this.writes += 1
  }

  // ---- driver helpers

  /**
   * Pre-load storage as if a previous session had saved this. Unspecified fields take defaults,
   * except `locationAsked`, which is true (a seeded session is not a first launch, so the app
   * watches location at once). A bare `new FakeStorage()` is a true first launch.
   */
  seed(doc: Partial<SavedDocument> = {}): this {
    this.raw = JSON.stringify({ ...defaultDocument(), locationAsked: true, ...doc })
    return this
  }

  /** What is saved right now, parsed like the app would parse it. */
  document(): SavedDocument {
    return parseDocument(this.raw)
  }
}
