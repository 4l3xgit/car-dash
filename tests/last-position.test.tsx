import { describe, expect, it } from 'vitest'
import { FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

describe('last known position', () => {
  it('is saved to storage when a fix arrives', () => {
    const { services } = renderApp()
    expect(services.storage.document().lastPosition).toBeNull()

    services.location.emitFix({ lat: 51.5074, lng: -0.1278, speed: 10 })

    expect(services.storage.document().lastPosition).toEqual({ lat: 51.5074, lng: -0.1278 })
  })

  it('follows the car when it moves on', () => {
    const { services } = renderApp()
    services.location.emitFix({ lat: 51.5074, lng: -0.1278 })

    services.location.emitFix({ lat: 51.6, lng: -0.2 })

    expect(services.storage.document().lastPosition).toEqual({ lat: 51.6, lng: -0.2 })
  })

  it('is not rewritten for tiny movements', () => {
    const { services } = renderApp()
    services.location.emitFix({ lat: 51.50741, lng: -0.12781 })
    const writes = services.storage.writes

    services.location.emitFix({ lat: 51.50742, lng: -0.12782 })

    expect(services.storage.writes).toBe(writes)
  })

  it('is kept across a reload, and not lost when the app starts without a fix', () => {
    const storage = new FakeStorage().seed({ lastPosition: { lat: 48.85, lng: 2.35 } })

    const { services } = renderApp({ storage })

    expect(services.storage.document().lastPosition).toEqual({ lat: 48.85, lng: 2.35 })
  })

  it('is not saved when permission is denied', () => {
    const { services } = renderApp()

    services.location.deny()

    expect(services.storage.writes).toBe(0)
  })

  it('leaves the rest of the saved settings alone', () => {
    const storage = new FakeStorage().seed({ theme: 'night', selectedPlaylistId: 'abc' })
    const { services } = renderApp({ storage })

    services.location.emitFix({ lat: 51.5, lng: -0.12 })

    expect(services.storage.document()).toMatchObject({ theme: 'night', selectedPlaylistId: 'abc' })
  })

  it('does not overwrite settings that changed in storage since the app started', () => {
    const { services } = renderApp()
    // Something else (another part of the app, another tab) saved a change after startup.
    services.storage.seed({ theme: 'day', playlists: [{ name: 'Road', id: 'p1' }] })

    services.location.emitFix({ lat: 51.5, lng: -0.12 })

    expect(services.storage.document()).toMatchObject({
      theme: 'day',
      playlists: [{ name: 'Road', id: 'p1' }],
      lastPosition: { lat: 51.5, lng: -0.12 },
    })
  })
})
