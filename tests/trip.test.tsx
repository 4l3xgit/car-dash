import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeClock, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const MIN = 60_000
const HOUR = 60 * MIN
const trip = () => screen.getByRole('group', { name: 'Trip time' })

describe('trip timer', () => {
  it('waits for movement, showing 0 min', () => {
    renderApp()

    expect(trip()).toHaveTextContent('0 min')
  })

  it('starts on the first fix above about 5 km/h and counts minutes', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 10 }) // 36 km/h
    services.clock.advance(7 * MIN)

    expect(trip()).toHaveTextContent('7 min')
  })

  it('does not start on slow fixes, or fixes with no speed', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 1 }) // 3.6 km/h
    services.location.emitFix({ speed: 0 })
    services.location.emitFix({ speed: null })
    services.clock.advance(10 * MIN)

    expect(trip()).toHaveTextContent('0 min')
    expect(services.storage.document().trip).toEqual({ state: 'waiting' })
  })

  it('starts counting from the moving fix, not from when the app opened', () => {
    const { services } = renderApp()
    services.clock.advance(20 * MIN) // parked, waiting

    services.location.emitFix({ speed: 2 }) // 7.2 km/h
    services.clock.advance(3 * MIN)

    expect(trip()).toHaveTextContent('3 min')
  })

  it('keeps counting from the original start when later fixes arrive', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 10 })
    services.clock.advance(4 * MIN)

    services.location.emitFix({ speed: 15 })
    services.clock.advance(MIN)

    expect(trip()).toHaveTextContent('5 min')
  })

  it('keeps counting through a stop', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 10 })
    services.clock.advance(2 * MIN)

    services.location.emitFix({ speed: 0 })
    services.clock.advance(2 * MIN)

    expect(trip()).toHaveTextContent('4 min')
  })

  it('shows hours and two-digit minutes from an hour up', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 10 })

    services.clock.advance(59 * MIN)
    expect(trip()).toHaveTextContent('59 min')

    services.clock.advance(MIN)
    expect(trip()).toHaveTextContent('1h 00m')

    services.clock.advance(HOUR + 5 * MIN)
    expect(trip()).toHaveTextContent('2h 05m')
  })

  it('Reset goes back to waiting, and it starts again only on movement', async () => {
    const { services, user } = renderApp()
    services.location.emitFix({ speed: 10 })
    services.clock.advance(12 * MIN)
    expect(trip()).toHaveTextContent('12 min')

    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(trip()).toHaveTextContent('0 min')
    services.clock.advance(5 * MIN)
    expect(trip()).toHaveTextContent('0 min')
    services.location.emitFix({ speed: 0 })
    expect(trip()).toHaveTextContent('0 min')

    services.location.emitFix({ speed: 10 })
    services.clock.advance(2 * MIN)
    expect(trip()).toHaveTextContent('2 min')
  })

  it('does not restart straight after Reset while the car is still moving', async () => {
    const { services, user } = renderApp()
    services.location.emitFix({ speed: 10 })
    services.clock.advance(3 * MIN)

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    services.clock.advance(MIN)

    expect(trip()).toHaveTextContent('0 min')
    expect(services.storage.document().trip).toEqual({ state: 'waiting' })
  })

  it('keeps a running trip across a reload', () => {
    const clock = new FakeClock()
    const storage = new FakeStorage().seed()
    const first = renderApp({ clock, storage })
    first.services.location.emitFix({ speed: 10 })
    clock.advance(25 * MIN)
    first.unmount()

    renderApp({ clock, storage })

    expect(trip()).toHaveTextContent('25 min')
    clock.advance(5 * MIN)
    expect(trip()).toHaveTextContent('30 min')
  })

  it('shows a trip saved by an earlier session, and a reset one stays reset after a reload', async () => {
    const clock = new FakeClock()
    const startedAt = clock.now() - (HOUR + 30 * MIN)
    const storage = new FakeStorage().seed({ trip: { state: 'running', startedAt } })

    const first = renderApp({ clock, storage })
    expect(trip()).toHaveTextContent('1h 30m')

    await first.user.click(screen.getByRole('button', { name: 'Reset' }))
    first.unmount()
    renderApp({ clock, storage })

    expect(trip()).toHaveTextContent('0 min')
  })
})
