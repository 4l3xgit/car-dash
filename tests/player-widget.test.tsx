import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeSpotify, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const roadTrip = { name: 'Road trip', id: 'RoadTrip0000000000000a' }
const focus = { name: 'Focus', id: 'Focus00000000000000bb' }
const jazz = { name: 'Jazz', id: 'Jazz000000000000000cc' }
const lists = [roadTrip, focus, jazz]
const urlOf = (id: string) => `https://open.spotify.com/playlist/${id}`

const withLists = (extra: Record<string, unknown> = {}) => new FakeStorage().seed({ playlists: lists, ...extra })
const widget = () => screen.getByRole('region', { name: 'Player' })
const next = () => screen.getByRole('button', { name: 'Next playlist' })
const previous = () => screen.getByRole('button', { name: 'Previous playlist' })
const play = () => screen.getByRole('button', { name: 'Play' })

describe('player widget (playlist chooser)', () => {
  it('shows the first saved playlist with a cover when nothing was chosen yet', () => {
    renderApp({ storage: withLists() })

    expect(widget()).toHaveTextContent('Road trip')
    expect(screen.getByRole('img', { name: 'Cover of Road trip' })).toBeInTheDocument()
  })

  it('shows the playlist that was selected last time', () => {
    renderApp({ storage: withLists({ selectedPlaylistId: jazz.id }) })

    expect(widget()).toHaveTextContent('Jazz')
  })

  it('shows the first playlist if the saved selection no longer exists', () => {
    renderApp({ storage: withLists({ selectedPlaylistId: 'gone' }) })

    expect(widget()).toHaveTextContent('Road trip')
  })

  it('next and previous flip through the playlists, wrapping around, and save the choice', async () => {
    const { user, services } = renderApp({ storage: withLists() })

    await user.click(next())
    expect(widget()).toHaveTextContent('Focus')
    await user.click(next())
    expect(widget()).toHaveTextContent('Jazz')
    await user.click(next())
    expect(widget()).toHaveTextContent('Road trip')
    await user.click(previous())
    expect(widget()).toHaveTextContent('Jazz')
    expect(services.storage.document().selectedPlaylistId).toBe(jazz.id)
  })

  it('remembers the selection across a re-render of the app', async () => {
    const storage = withLists()
    const first = renderApp({ storage })
    await first.user.click(next())
    first.unmount()

    renderApp({ storage })

    expect(widget()).toHaveTextContent('Focus')
  })

  it('play opens the shown playlist in Spotify', async () => {
    const { user, services } = renderApp({ storage: withLists() })

    await user.click(next())
    await user.click(play())

    expect(services.opener.opened).toEqual([urlOf(focus.id)])
  })

  it('gives the same playlist the same cover every time, and different playlists different covers', async () => {
    const cover = (name: string) => screen.getByRole('img', { name: `Cover of ${name}` }).getAttribute('style')
    const first = renderApp({ storage: withLists() })
    const roadTripCover = cover('Road trip')
    await first.user.click(next())
    const focusCover = cover('Focus')
    first.unmount()

    renderApp({ storage: withLists() })

    expect(cover('Road trip')).toBe(roadTripCover)
    expect(roadTripCover).not.toBe(focusCover)
    expect(roadTripCover).toBeTruthy()
  })

  it('with one playlist, next and previous keep showing it', async () => {
    const { user } = renderApp({ storage: new FakeStorage().seed({ playlists: [roadTrip] }) })

    await user.click(next())
    await user.click(previous())

    expect(widget()).toHaveTextContent('Road trip')
  })

  describe('with no playlists', () => {
    it('says to add one in settings, and still opens Spotify', async () => {
      const { user, services } = renderApp()

      expect(widget()).toHaveTextContent('Add a playlist in settings')
      expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Open Spotify' }))

      expect(services.opener.opened).toEqual(['https://open.spotify.com/'])
    })
  })

  describe('whatever the Spotify connection', () => {
    it('stays a chooser and never calls Spotify, even when connected', async () => {
      const { user, services } = renderApp({ storage: withLists(), spotify: new FakeSpotify('connected') })

      await user.click(next())
      await user.click(play())

      expect(services.spotify.calls).toEqual([])
      expect(services.opener.opened).toEqual([urlOf(focus.id)])
    })
  })
})

describe('page 1 Spotify button', () => {
  it('opens Spotify itself', async () => {
    const { user, services } = renderApp()

    await user.click(screen.getByRole('button', { name: 'Spotify' }))

    expect(services.opener.opened).toEqual(['https://open.spotify.com/'])
  })
})
