import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeClock } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const at = (y: number, mo: number, d: number, h: number, mi: number, s = 0) =>
  new Date(y, mo - 1, d, h, mi, s).getTime()

describe('dashboard clock', () => {
  it('shows the date and the time in 24-hour format', () => {
    renderApp({ clock: new FakeClock(at(2026, 12, 7, 8, 30)) })

    expect(screen.getByText('08:30')).toBeInTheDocument()
    expect(screen.getByText('Mon 7 Dec')).toBeInTheDocument()
  })

  it('uses 24-hour time in the afternoon', () => {
    renderApp({ clock: new FakeClock(at(2026, 12, 7, 17, 5)) })

    expect(screen.getByText('17:05')).toBeInTheDocument()
  })

  it('ticks as the clock advances', () => {
    const { services } = renderApp({ clock: new FakeClock(at(2026, 12, 7, 8, 30)) })

    services.clock.advance(60_000)
    expect(screen.getByText('08:31')).toBeInTheDocument()

    services.clock.advance(5 * 60_000)
    expect(screen.getByText('08:36')).toBeInTheDocument()
  })

  it('rolls the date over at midnight', () => {
    const { services } = renderApp({ clock: new FakeClock(at(2026, 12, 7, 23, 59, 30)) })
    expect(screen.getByText('Mon 7 Dec')).toBeInTheDocument()

    services.clock.advance(60_000)

    expect(screen.getByText('00:00')).toBeInTheDocument()
    expect(screen.getByText('Tue 8 Dec')).toBeInTheDocument()
  })

  it('stops ticking when the app is unmounted', () => {
    const { services, unmount } = renderApp()
    unmount()

    expect(services.clock.pendingTimers).toBe(0)
  })
})
