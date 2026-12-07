import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const ID = '37i9dQZF1DXcBWIGoYBM5M'
const link = (id = ID) => `https://open.spotify.com/playlist/${id}`

async function openPlaylistSettings(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Settings' }))
  await user.click(screen.getByRole('tab', { name: 'Playlists' }))
}

async function addPlaylist(user: UserEvent, pasted: string, name: string) {
  const linkBox = screen.getByRole('textbox', { name: 'Spotify link' })
  const nameBox = screen.getByRole('textbox', { name: 'Name' })
  await user.clear(linkBox)
  await user.clear(nameBox)
  if (pasted) await user.type(linkBox, pasted)
  if (name) await user.type(nameBox, name)
  await user.click(screen.getByRole('button', { name: 'Add playlist' }))
}

const seeded = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ name: `List ${i + 1}`, id: `id${i + 1}` }))

describe('playlists in settings: adding', () => {
  it('saves a pasted share link under the name given', async () => {
    const { user, services } = renderApp()
    await openPlaylistSettings(user)

    await addPlaylist(user, link(), 'Road trip')

    expect(services.storage.document().playlists).toEqual([{ name: 'Road trip', id: ID }])
    expect(screen.getByDisplayValue('Road trip')).toBeInTheDocument()
  })

  it.each([
    ['a plain share link', `https://open.spotify.com/playlist/${ID}`],
    ['a link with ?si=', `https://open.spotify.com/playlist/${ID}?si=0123456789abcdef`],
    [
      'a link with several query parameters',
      `https://open.spotify.com/playlist/${ID}?si=abc123&pt=xyz&utm_source=copy-link&utm_medium=share`,
    ],
    ['a link with a locale prefix', `https://open.spotify.com/intl-fr/playlist/${ID}`],
    ['a link with a locale prefix and ?si=', `https://open.spotify.com/intl-pt/playlist/${ID}?si=abc`],
    ['a link with a regional locale prefix', `https://open.spotify.com/intl-pt-br/playlist/${ID}?si=abc`],
    ['a link with a trailing slash', `https://open.spotify.com/playlist/${ID}/`],
    ['a link with surrounding spaces', `  https://open.spotify.com/playlist/${ID}  `],
    ['a link without the https://', `open.spotify.com/playlist/${ID}?si=abc`],
    ['a spotify: URI', `spotify:playlist:${ID}`],
  ])('accepts %s', async (_label, pasted) => {
    const { user, services } = renderApp()
    await openPlaylistSettings(user)

    await addPlaylist(user, pasted, 'Mix')

    expect(services.storage.document().playlists).toEqual([{ name: 'Mix', id: ID }])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it.each([
    ['a track link', `https://open.spotify.com/track/${ID}?si=abc`],
    ['a track link with a locale prefix', `https://open.spotify.com/intl-fr/track/${ID}`],
    ['an album link', `https://open.spotify.com/album/${ID}`],
    ['an artist link', `https://open.spotify.com/artist/${ID}`],
    ['a track URI', `spotify:track:${ID}`],
    ['an album URI', `spotify:album:${ID}`],
    ['a playlist link with no ID', 'https://open.spotify.com/playlist/'],
    ['a playlist path on another site', `https://example.com/playlist/${ID}`],
    ['a spotify.com look-alike', `https://open.spotify.com.evil.example/playlist/${ID}`],
    ['plain text', 'my favourite songs'],
    ['an ID on its own', ID],
  ])('rejects %s with a clear error and saves nothing', async (_label, pasted) => {
    const { user, services } = renderApp()
    await openPlaylistSettings(user)

    await addPlaylist(user, pasted, 'Nope')

    expect(screen.getByRole('alert')).toHaveTextContent(/isn.t a spotify playlist link/i)
    expect(services.storage.document().playlists).toEqual([])
  })

  it('rejects an empty link and an empty name', async () => {
    const { user, services } = renderApp()
    await openPlaylistSettings(user)

    await addPlaylist(user, '', 'Nameless link')
    expect(screen.getByRole('alert')).toHaveTextContent(/paste a spotify playlist link/i)

    await addPlaylist(user, link(), '')
    expect(screen.getByRole('alert')).toHaveTextContent(/give the playlist a name/i)
    expect(services.storage.document().playlists).toEqual([])
  })

  it('does not add the same playlist twice', async () => {
    const storage = new FakeStorage().seed({ playlists: [{ name: 'Road trip', id: ID }] })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    await addPlaylist(user, link(), 'Again')

    expect(screen.getByRole('alert')).toHaveTextContent(/already saved/i)
    expect(services.storage.document().playlists).toHaveLength(1)
  })

  it('clears the form after a playlist is added, ready for the next', async () => {
    const { user } = renderApp()
    await openPlaylistSettings(user)

    await addPlaylist(user, link(), 'Road trip')

    expect(screen.getByRole('textbox', { name: 'Spotify link' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('')
  })
})

describe('playlists in settings: limit, rename, reorder, delete', () => {
  it('stops at 6 playlists with a clear message', async () => {
    const storage = new FakeStorage().seed({ playlists: seeded(6) })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    expect(screen.getByText(/maximum of 6 playlists/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add playlist' })).not.toBeInTheDocument()
    expect(services.storage.document().playlists).toHaveLength(6)
  })

  it('lets a 6th playlist be added but not a 7th', async () => {
    const storage = new FakeStorage().seed({ playlists: seeded(5) })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    await addPlaylist(user, link(), 'Sixth')

    expect(services.storage.document().playlists).toHaveLength(6)
    expect(screen.getByText(/maximum of 6 playlists/i)).toBeInTheDocument()
  })

  it('renames a playlist and keeps the new name', async () => {
    const storage = new FakeStorage().seed({ playlists: [{ name: 'Old', id: ID }] })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    const box = screen.getByRole('textbox', { name: 'Name of playlist 1' })
    await user.clear(box)
    await user.type(box, 'New name')

    expect(services.storage.document().playlists).toEqual([{ name: 'New name', id: ID }])
  })

  it('does not save an empty name: it keeps the old one, says so, and puts it back when the driver leaves the field', async () => {
    const storage = new FakeStorage().seed({ playlists: [{ name: 'Old', id: ID }] })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    const box = screen.getByRole('textbox', { name: 'Name of playlist 1' })
    await user.clear(box)

    expect(screen.getByRole('alert')).toHaveTextContent(/name/i)
    expect(services.storage.document().playlists).toEqual([{ name: 'Old', id: ID }])

    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Name of playlist 1' })).toHaveValue('Old')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not save a name of only spaces', async () => {
    const storage = new FakeStorage().seed({ playlists: [{ name: 'Old', id: ID }] })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    const box = screen.getByRole('textbox', { name: 'Name of playlist 1' })
    await user.clear(box)
    await user.type(box, '   ')

    expect(services.storage.document().playlists).toEqual([{ name: 'Old', id: ID }])
  })

  it('moves a playlist up and down', async () => {
    const storage = new FakeStorage().seed({ playlists: seeded(3) })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    await user.click(screen.getByRole('button', { name: 'Move List 3 up' }))
    expect(services.storage.document().playlists.map((p) => p.name)).toEqual(['List 1', 'List 3', 'List 2'])

    await user.click(screen.getByRole('button', { name: 'Move List 1 down' }))
    expect(services.storage.document().playlists.map((p) => p.name)).toEqual(['List 3', 'List 1', 'List 2'])
  })

  it('cannot move the first playlist up or the last one down', async () => {
    const storage = new FakeStorage().seed({ playlists: seeded(2) })
    const { user } = renderApp({ storage })
    await openPlaylistSettings(user)

    expect(screen.getByRole('button', { name: 'Move List 1 up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move List 2 down' })).toBeDisabled()
  })

  it('deletes a playlist, and frees a slot', async () => {
    const storage = new FakeStorage().seed({ playlists: seeded(6) })
    const { user, services } = renderApp({ storage })
    await openPlaylistSettings(user)

    await user.click(screen.getByRole('button', { name: 'Delete List 2' }))

    expect(services.storage.document().playlists.map((p) => p.name)).toEqual([
      'List 1',
      'List 3',
      'List 4',
      'List 5',
      'List 6',
    ])
    expect(screen.getByRole('button', { name: 'Add playlist' })).toBeInTheDocument()
  })
})
