import { act } from '@testing-library/react'

/**
 * Fake driver helpers (clock.advance, location.emitFix, ...) change what the
 * app renders outside of a user event, so they run inside React's `act`.
 * Use `inAct` for synchronous drivers and `inActAsync` for ones that also
 * need pending promises (fetches, Spotify calls) to settle.
 */
export function inAct(fn: () => void): void {
  act(fn)
}

export async function inActAsync(fn: () => void | Promise<void>): Promise<void> {
  await act(async () => {
    await fn()
  })
}
