import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeClock, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const look = () => document.documentElement.dataset.theme
const utc = (h: number, mi = 0) => Date.UTC(2026, 11, 7, h, mi)
const LONDON = { lat: 51.5074, lng: -0.1278 }

describe('saved document shared across the app', () => {
  it('shows one part of the app what another part saved: a fix from location flips the Auto theme', () => {
    // 22:00 UTC in London in December is well after sunset, but with no known place the look is Day.
    const { services } = renderApp({ clock: new FakeClock(utc(22)) })
    expect(look()).toBe('day')

    services.location.emitFix(LONDON)

    expect(look()).toBe('night')
  })

  it('applies a theme chosen in settings to the whole app, and saves it', async () => {
    const { services, user } = renderApp({ clock: new FakeClock(utc(12)) })
    expect(look()).toBe('day')

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: 'Night' }))

    expect(look()).toBe('night')
    expect(services.storage.document().theme).toBe('night')
  })

  it('keeps changes made in storage by someone else when saving', async () => {
    const { services, user } = renderApp({ clock: new FakeClock(utc(12)) })
    services.storage.seed({ theme: 'auto', selectedPlaylistId: 'p9' })

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: 'Night' }))

    expect(services.storage.document()).toMatchObject({ theme: 'night', selectedPlaylistId: 'p9' })
  })

  it('starts from what an earlier session saved', () => {
    const storage = new FakeStorage().seed({ theme: 'night' })

    renderApp({ clock: new FakeClock(utc(12)), storage })

    expect(look()).toBe('night')
  })
})
