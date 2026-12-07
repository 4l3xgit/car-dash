import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../src/testing/renderApp'

const gauge = () => screen.getByRole('meter', { name: 'Speed' })

describe('speed gauge', () => {
  it('shows the speed in km/h, rounded, and fills the gauge in proportion', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 14.5 }) // 52.2 km/h

    expect(gauge()).toHaveTextContent('52')
    expect(gauge()).toHaveTextContent('km/h')
    expect(gauge()).toHaveAttribute('aria-valuemin', '0')
    expect(gauge()).toHaveAttribute('aria-valuemax', '180')
    expect(gauge()).toHaveAttribute('aria-valuenow', '52')
  })

  it('rounds to the nearest km/h', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 27.8 }) // 100.08 km/h
    expect(gauge()).toHaveAttribute('aria-valuetext', '100 km/h')

    services.location.emitFix({ speed: 27.9 }) // 100.44 km/h
    expect(gauge()).toHaveAttribute('aria-valuetext', '100 km/h')

    services.location.emitFix({ speed: 28 }) // 100.8 km/h
    expect(gauge()).toHaveAttribute('aria-valuetext', '101 km/h')
  })

  it('shows the real number above 180 km/h, with the gauge full and clamped', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 55.6 }) // 200.16 km/h

    expect(gauge()).toHaveTextContent('200')
    expect(gauge()).toHaveAttribute('aria-valuenow', '180')
  })

  it('shows dashes, not a number, before the first fix', () => {
    renderApp()

    expect(gauge()).toHaveTextContent('--')
    expect(gauge()).not.toHaveTextContent(/\d/)
    expect(gauge()).toHaveAttribute('aria-valuenow', '0')
  })

  it('shows dashes when a fix has no speed, then recovers on the next fix with one', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 14.5 })

    services.location.emitFix({ speed: null })
    expect(gauge()).toHaveTextContent('--')
    expect(gauge()).not.toHaveTextContent(/\d/)
    expect(gauge()).toHaveAttribute('aria-valuenow', '0')

    services.location.emitFix({ speed: 10 })
    expect(gauge()).toHaveTextContent('36')
  })

  it('shows 0 when the car is standing still', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 0 })

    expect(gauge()).toHaveTextContent('0')
    expect(gauge()).not.toHaveTextContent('--')
  })
})

const heading = () => screen.getByRole('group', { name: 'Heading' })

describe('heading', () => {
  it('shows a dash before any heading is known', () => {
    const { services } = renderApp()

    expect(heading()).toHaveTextContent('--')

    services.location.emitFix({ speed: 10, heading: null })
    expect(heading()).toHaveTextContent('--')
  })

  it.each([
    [0, 'N'],
    [22, 'N'],
    [23, 'NE'],
    [45, 'NE'],
    [90, 'E'],
    [135, 'SE'],
    [180, 'S'],
    [225, 'SW'],
    [270, 'W'],
    [315, 'NW'],
    [337, 'NW'],
    [338, 'N'],
    [359.9, 'N'],
  ])('maps %s degrees to %s', (degrees, point) => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 10, heading: degrees })

    expect(heading()).toHaveTextContent(new RegExp(`^${point}$`))
  })

  it('keeps the last known heading when a fix has none', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 10, heading: 90 })

    services.location.emitFix({ speed: 0, heading: null })
    expect(heading()).toHaveTextContent(/^E$/)

    services.location.emitFix({ speed: 10, heading: 180 })
    expect(heading()).toHaveTextContent(/^S$/)
  })
})

describe('when location permission is denied', () => {
  it('shows dashes and a short note, while the clock and other pages still work', async () => {
    const { services, user } = renderApp()
    services.location.emitFix({ speed: 14.5, heading: 90 })

    services.location.deny()

    expect(gauge()).toHaveTextContent('--')
    expect(gauge()).not.toHaveTextContent(/\d/)
    expect(heading()).toHaveTextContent('--')
    expect(screen.getByText(/location is off/i)).toBeInTheDocument()
    expect(screen.getByText('08:30')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Navigate' }))
    expect(screen.getByRole('heading', { name: 'Navigate' })).toBeInTheDocument()
  })

  it('recovers if a fix arrives later', () => {
    const { services } = renderApp()
    services.location.deny()

    services.location.emitFix({ speed: 10, heading: 0 })

    expect(gauge()).toHaveTextContent('36')
    expect(screen.queryByText(/location is off/i)).not.toBeInTheDocument()
  })

  it('shows no note while location works', () => {
    const { services } = renderApp()
    services.location.emitFix({ speed: 10 })

    expect(screen.queryByText(/location is off/i)).not.toBeInTheDocument()
  })
})

describe('watching the position', () => {
  it('starts watching once, however many fixes arrive', () => {
    const { services } = renderApp()

    services.location.emitFix({ speed: 1 })
    services.location.emitFix({ speed: 2 })

    expect(services.location.watchCalls).toBe(1)
  })

  it('stops watching when the app goes away', () => {
    const { services, unmount } = renderApp()
    unmount()

    expect(services.location.watching).toBe(false)
  })
})
