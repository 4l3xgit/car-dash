import type { Cancel, Screen } from '../../services/types'
import { inAct } from '../act'

export class FakeScreen implements Screen {
  private visible = true
  private listeners = new Set<(visible: boolean) => void>()
  private holds = 0

  isVisible(): boolean {
    return this.visible
  }

  onVisibilityChange(listener: (visible: boolean) => void): Cancel {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  keepAwake(): Cancel {
    this.holds += 1
    let released = false
    return () => {
      if (!released) this.holds -= 1
      released = true
    }
  }

  // ---- driver helpers

  /** The page goes off screen (app switch, lock) or comes back. */
  setVisible(visible: boolean): void {
    this.visible = visible
    inAct(() => this.listeners.forEach((l) => l(visible)))
  }

  /** Is something currently asking for the screen to stay awake? */
  get awakeRequested(): boolean {
    return this.holds > 0
  }
}
