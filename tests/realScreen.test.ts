import { afterEach, describe, expect, it, vi } from 'vitest'
import { realScreen } from '../src/services/real/screen'

afterEach(() => vi.unstubAllGlobals())

describe('real Screen adapter without Wake Lock support', () => {
  it('asks for and releases a wake lock without an error', () => {
    // jsdom has no navigator.wakeLock, like an unsupporting browser.
    expect(() => realScreen.acquireWakeLock()()).not.toThrow()
  })

  it('swallows a refused request', async () => {
    const request = vi.fn(() => Promise.reject(new Error('NotAllowedError')))
    vi.stubGlobal('navigator', { wakeLock: { request } })

    const release = realScreen.acquireWakeLock()
    await Promise.resolve()

    expect(request).toHaveBeenCalledWith('screen')
    expect(() => release()).not.toThrow()
  })
})
