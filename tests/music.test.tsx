import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FakeSpotify, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const lists = [
  { name: 'Road trip', id: 'RoadTrip0000000000000a' },
  { name: 'Focus', id: 'Focus00000000000000bb' },
  { name: 'Jazz', id: 'Jazz000000000000000cc' },
]
const urlOf = (id: string) => `https://open.spotify.com/playlist/${id}`

const withLists = (extra: Record<string, unknown> = {}) => new FakeStorage().seed({ playlists: lists, ...extra })

async function goToMusic(user: UserEvent) {
  await user.click(screen.getByRole('tab', { name: 'Music' }))
}

describe('Music page', () => {
  it('shows each saved playlist as a button that opens it in Spotify', async () => {
    const { user, services } = renderApp({ storage: withLists() })
    await goToMusic(user)

    expect(screen.getByRole('heading', { name: 'Music' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Focus' }))

    expect(services.opener.opened).toEqual([urlOf('Focus00000000000000bb')])
  })

  it('lists the playlists in their saved order', async () => {
    const { user } = renderApp({ storage: withLists() })
    await goToMusic(user)

    const list = screen.getByRole('list', { name: 'Playlists' })
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual(['Road trip', 'Focus', 'Jazz'])
  })

  it('"Open Spotify" opens Spotify itself', async () => {
    const { user, services } = renderApp({ storage: withLists() })
    await goToMusic(user)

    await user.click(screen.getByRole('button', { name: 'Open Spotify' }))

    expect(services.opener.opened).toEqual(['https://open.spotify.com/'])
  })

  it('"Edit playlists" opens settings at the Playlists section', async () => {
    const { user } = renderApp({ storage: withLists() })
    await goToMusic(user)

    await user.click(screen.getByRole('button', { name: 'Edit playlists' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Playlists', selected: true })).toBeInTheDocument()
  })

  it('with no playlists, says so and still offers Open Spotify and Edit playlists', async () => {
    const { user, services } = renderApp()
    await goToMusic(user)

    expect(screen.getByText(/no playlists yet/i)).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Playlists' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit playlists' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open Spotify' }))
    expect(services.opener.opened).toEqual(['https://open.spotify.com/'])
  })

  it('opens playlists through the Opener and never starts them through the Spotify service, even when connected', async () => {
    const { user, services } = renderApp({ storage: withLists(), spotify: new FakeSpotify('connected') })
    await goToMusic(user)
    await user.click(screen.getByRole('button', { name: 'Road trip' }))

    expect(services.spotify.commands('playPlaylist')).toEqual([])
    expect(services.opener.opened).toEqual([urlOf('RoadTrip0000000000000a')])
  })
})
