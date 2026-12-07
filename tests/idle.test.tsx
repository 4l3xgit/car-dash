import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeClock } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const dot = (name: string) => screen.getByRole('tab', { name })

describe('returning to the Dashboard when idle', () => {
  it.each(['Navigate', 'Music'])('goes back from %s after 10 s without a touch', async (page) => {
    const clock = new FakeClock()
    const { user } = renderApp({ clock })
    await user.click(dot(page))

    clock.advance(9_999)
    expect(dot(page)).toHaveAttribute('aria-selected', 'true')

    clock.advance(1)
    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
    expect(dot(page)).toHaveAttribute('aria-selected', 'false')
  })

  it('restarts the countdown on every touch', async () => {
    const clock = new FakeClock()
    const { user } = renderApp({ clock })
    await user.click(dot('Navigate'))

    clock.advance(6_000)
    await user.click(screen.getByRole('heading', { name: 'Navigate' }))
    clock.advance(6_000)
    expect(dot('Navigate')).toHaveAttribute('aria-selected', 'true')

    clock.advance(4_000)
    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
  })

  it('counts from the last touch even when the touch is a swipe start', async () => {
    const clock = new FakeClock()
    const { user } = renderApp({ clock })
    await user.click(dot('Music'))

    clock.advance(8_000)
    await user.pointer({ keys: '[TouchA>]', target: screen.getByRole('heading', { name: 'Music' }) })
    clock.advance(8_000)
    expect(dot('Music')).toHaveAttribute('aria-selected', 'true')

    clock.advance(2_000)
    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
  })

  it('does nothing on the Dashboard', async () => {
    const clock = new FakeClock()
    renderApp({ clock })

    clock.advance(60_000)

    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
  })

  it('does not count time spent on the Dashboard towards the next visit', async () => {
    const clock = new FakeClock()
    const { user } = renderApp({ clock })

    clock.advance(30_000)
    await user.click(dot('Music'))
    clock.advance(5_000)

    expect(dot('Music')).toHaveAttribute('aria-selected', 'true')
  })
})
