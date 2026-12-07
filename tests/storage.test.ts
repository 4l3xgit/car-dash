import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const look = () => document.documentElement.dataset.theme

/** A storage holding this exact text, as if an earlier version of the app (or a bug) had written it. */
function storageWith(raw: string): FakeStorage {
  const storage = new FakeStorage()
  storage.raw = raw
  return storage
}

describe('saved settings on start-up', () => {
  it('starts with defaults when nothing is saved', () => {
    renderApp({ storage: new FakeStorage() })

    expect(look()).toBe('day') // Auto theme, no known place
    expect(screen.getByText('Add a playlist in settings')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Trip time' })).toHaveTextContent('0 min')
  })

  it('restores what was saved', () => {
    const storage = new FakeStorage().seed({
      theme: 'night',
      playlists: [{ name: 'Drive', id: 'abc' }],
      selectedPlaylistId: 'abc',
    })

    renderApp({ storage })

    expect(look()).toBe('night')
    expect(screen.getByRole('img', { name: 'Cover of Drive' })).toBeInTheDocument()
  })

  it('fills in fields missing from an older save', () => {
    renderApp({ storage: storageWith(JSON.stringify({ version: 1, theme: 'night' })) })

    expect(look()).toBe('night')
    expect(screen.getByText('Add a playlist in settings')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Trip time' })).toHaveTextContent('0 min')
  })

  it.each([
    ['corrupt JSON', '{nope'],
    ['not an object', '42'],
    ['a list', '[]'],
    ['no version', JSON.stringify({ theme: 'night', playlists: [{ name: 'Drive', id: 'abc' }] })],
    ['a version from the future', JSON.stringify({ version: 999, theme: 'night', playlists: [{ name: 'Drive', id: 'abc' }] })],
  ])('falls back to defaults for %s', (_name, raw) => {
    renderApp({ storage: storageWith(raw) })

    expect(look()).toBe('day')
    expect(screen.queryByRole('img', { name: 'Cover of Drive' })).not.toBeInTheDocument()
    expect(screen.getByText('Add a playlist in settings')).toBeInTheDocument()
  })

  it('replaces unreadable data with a fresh document the next time something is saved', async () => {
    const { services, user } = renderApp({ storage: storageWith('{nope') })

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('radio', { name: 'Night' }))

    expect(services.storage.document().theme).toBe('night')
  })
})
