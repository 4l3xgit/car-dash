import { describe, expect, it } from 'vitest'
import { FakeScreen } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

describe('keeping the screen awake', () => {
  it('asks for the screen to stay awake while the app is visible', () => {
    const { services } = renderApp()

    expect(services.screen.awakeRequested).toBe(true)
    expect(services.screen.wakeLockRequests).toBe(1)
  })

  it('lets go while hidden and asks again when visible again, every time', () => {
    const { services } = renderApp()

    services.screen.setVisible(false)
    expect(services.screen.awakeRequested).toBe(false)

    services.screen.setVisible(true)
    expect(services.screen.awakeRequested).toBe(true)
    expect(services.screen.wakeLockRequests).toBe(2)

    services.screen.setVisible(false)
    services.screen.setVisible(true)
    expect(services.screen.awakeRequested).toBe(true)
    expect(services.screen.wakeLockRequests).toBe(3)
  })

  it('does not ask when the app starts hidden, until it becomes visible', () => {
    const screen = new FakeScreen()
    screen.setVisible(false)
    renderApp({ screen })
    expect(screen.awakeRequested).toBe(false)

    screen.setVisible(true)
    expect(screen.awakeRequested).toBe(true)
  })

  it('releases the wake lock when the app unmounts', () => {
    const { services, unmount } = renderApp()

    unmount()

    expect(services.screen.awakeRequested).toBe(false)
  })
})
