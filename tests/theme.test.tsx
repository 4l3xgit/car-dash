import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeClock, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

/** The look the app is showing right now: "day" or "night". */
const look = () => document.documentElement.dataset.theme

const utc = (y: number, mo: number, d: number, h: number, mi: number, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s)
const MIN = 60_000

// Sunrise and sunset for 7 Dec 2026, from api.sunrise-sunset.org (UTC).
// The times are sunrise-sunset.org's, not computed by the app's own code.
const PLACES = {
  // London: sunrise 07:51:32, sunset 15:52:22
  london: { lat: 51.5074, lng: -0.1278, sunrise: utc(2026, 12, 7, 7, 51, 32), sunset: utc(2026, 12, 7, 15, 52, 22) },
  // Sydney (UTC+11 in December): sunrise 6 Dec 18:36:55, sunset 7 Dec 08:55:56
  sydney: { lat: -33.8688, lng: 151.2093, sunrise: utc(2026, 12, 6, 18, 36, 55), sunset: utc(2026, 12, 7, 8, 55, 56) },
  // Los Angeles (UTC-8): sunrise 14:45:30, sunset falls on the next UTC day, 8 Dec 00:43:36
  losAngeles: { lat: 34.0522, lng: -118.2437, sunrise: utc(2026, 12, 7, 14, 45, 30), sunset: utc(2026, 12, 8, 0, 43, 36) },
}

function appAt(place: keyof typeof PLACES, at: number) {
  const { lat, lng } = PLACES[place]
  return renderApp({ clock: new FakeClock(at), storage: new FakeStorage().seed({ lastPosition: { lat, lng } }) })
}

describe('Auto theme', () => {
  for (const [name, p] of Object.entries(PLACES)) {
    const place = name as keyof typeof PLACES
    it(`${name}: Day just before sunset, Night just after`, () => {
      const { services } = appAt(place, p.sunset - MIN)
      expect(look()).toBe('day')

      services.clock.advance(2 * MIN) // 1 minute past sunset
      expect(look()).toBe('night')
    })

    it(`${name}: Night before sunrise, Day after`, () => {
      const { services } = appAt(place, p.sunrise - MIN)
      expect(look()).toBe('night')
      services.clock.advance(2 * MIN)
      expect(look()).toBe('day')
    })
  }

  it('is Day when no position is known yet, even at midnight', () => {
    renderApp({ clock: new FakeClock(utc(2026, 12, 7, 0, 0)) })
    expect(look()).toBe('day')
  })

  it('switches to the real place once a fix arrives', () => {
    const { services } = renderApp({ clock: new FakeClock(PLACES.london.sunset + 30 * MIN) })
    expect(look()).toBe('day')

    services.location.emitFix({ lat: PLACES.london.lat, lng: PLACES.london.lng })

    expect(look()).toBe('night')
  })

  it('leaves no look on the page once the app is gone', () => {
    const app = renderApp()
    expect(look()).toBe('day')

    app.unmount()

    expect(look()).toBeUndefined()
  })

  it('has no sunrise or sunset near the pole in midwinter: Night, and in midsummer: Day', () => {
    const first = renderApp({
      clock: new FakeClock(utc(2026, 12, 21, 12, 0)),
      storage: new FakeStorage().seed({ lastPosition: { lat: 78.2, lng: 15.6 } }),
    })
    expect(look()).toBe('night')
    first.unmount()
    renderApp({
      clock: new FakeClock(utc(2026, 6, 21, 0, 0)),
      storage: new FakeStorage().seed({ lastPosition: { lat: 78.2, lng: 15.6 } }),
    })
    expect(look()).toBe('day')
  })
})

describe('theme choice', () => {
  const night = PLACES.london.sunset + 60 * MIN
  const noon = utc(2026, 12, 7, 12, 0)
  const atLondon = (at: number, theme?: 'auto' | 'day' | 'night') =>
    renderApp({
      clock: new FakeClock(at),
      storage: new FakeStorage().seed({ lastPosition: PLACES.london, ...(theme && { theme }) }),
    })

  it('defaults to Auto', async () => {
    const { user } = atLondon(noon)
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('radio', { name: 'Auto', checked: true })).toBeInTheDocument()
  })

  it('Night forces the dimmed look at midday, and Day forces full brightness at night', async () => {
    const midday = atLondon(noon)
    await midday.user.click(screen.getByRole('button', { name: 'Settings' }))
    await midday.user.click(screen.getByRole('radio', { name: 'Night' }))
    expect(look()).toBe('night')
    expect(screen.getByRole('radio', { name: 'Night', checked: true })).toBeInTheDocument()
    midday.unmount()

    const late = atLondon(night)
    expect(look()).toBe('night')
    await late.user.click(screen.getByRole('button', { name: 'Settings' }))
    await late.user.click(screen.getByRole('radio', { name: 'Day' }))
    expect(look()).toBe('day')
  })

  it('stays forced as time passes', async () => {
    const { user, services } = atLondon(noon)
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: 'Night' }))

    services.clock.advance(24 * 60 * MIN)

    expect(look()).toBe('night')
  })

  it('is saved, and survives a re-render from Storage', async () => {
    const first = atLondon(noon)
    await first.user.click(screen.getByRole('button', { name: 'Settings' }))
    await first.user.click(screen.getByRole('radio', { name: 'Night' }))
    expect(first.services.storage.document().theme).toBe('night')
    first.unmount()

    renderApp({ clock: new FakeClock(noon), storage: first.services.storage })

    expect(look()).toBe('night')
  })

  it('returning to Auto follows the sun again', async () => {
    const { user } = atLondon(noon, 'night')
    expect(look()).toBe('night')
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: 'Auto' }))
    expect(look()).toBe('day')
  })
})
