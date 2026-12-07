import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Playback } from '../src/services/types'
import { FakeSpotify, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const roadTrip = { name: 'Road trip', id: 'RoadTrip0000000000000a' }
const focus = { name: 'Focus', id: 'Focus00000000000000bb' }

const song: Playback = {
  track: 'Blue in Green',
  artist: 'Miles Davis',
  artUrl: 'https://i.scdn.co/image/abc',
  isPlaying: true,
  progressMs: 30_000,
  durationMs: 120_000,
}

const storage = () => new FakeStorage().seed({ playlists: [roadTrip, focus] })
const widget = () => screen.getByRole('region', { name: 'Player' })
const bar = () => within(widget()).getByRole('progressbar', { name: 'Track progress' })

/** Render with a connected fake that is playing `song`, and let the first poll finish. */
async function playing(playback: Playback | null = song, extra: Partial<Parameters<typeof renderApp>[0]> = {}) {
  const spotify = new FakeSpotify('connected')
  spotify.setPlayback(playback)
  const app = renderApp({ storage: storage(), spotify, ...extra })
  await app.services.clock.advanceAsync(0)
  return app
}

describe('real player', () => {
  it('shows track, artist and album art, with a pause button while playing', async () => {
    await playing()

    expect(widget()).toHaveTextContent('Blue in Green')
    expect(widget()).toHaveTextContent('Miles Davis')
    expect(within(widget()).getByRole('img', { name: 'Album art' })).toHaveAttribute('src', 'https://i.scdn.co/image/abc')
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
  })

  it('shows a play button when paused', async () => {
    await playing({ ...song, isPlaying: false })

    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
  })

  it('stays a playlist chooser while not connected and makes no Spotify calls', async () => {
    const { services } = renderApp({ storage: storage() })

    expect(widget()).toHaveTextContent('Road trip')
    expect(services.spotify.calls).toEqual([])
  })

  it('stays a playlist chooser until the first poll answers', async () => {
    const spotify = new FakeSpotify('connected')
    spotify.setPlayback(song)
    renderApp({ storage: storage(), spotify })

    expect(widget()).toHaveTextContent('Road trip')
    expect(screen.getByRole('button', { name: 'Next playlist' })).toBeInTheDocument()
  })

  it('stays a playlist chooser when the first poll has no network, then shows the player once a poll works', async () => {
    const spotify = new FakeSpotify('connected')
    spotify.setPlayback(song)
    spotify.failNext('network')
    const { services } = renderApp({ storage: storage(), spotify })
    await services.clock.advanceAsync(0)

    expect(screen.getByRole('button', { name: 'Next playlist' })).toBeInTheDocument()

    await services.clock.advanceAsync(5000)
    expect(widget()).toHaveTextContent('Blue in Green')
    expect(widget()).not.toHaveTextContent('Offline')
  })

  describe('progress bar', () => {
    it('shows how far into the track it is', async () => {
      await playing()

      expect(bar()).toHaveAttribute('aria-valuenow', '30')
      expect(bar()).toHaveAttribute('aria-valuemax', '120')
    })

    it('fills with the clock between polls while playing', async () => {
      const { services } = await playing()

      await services.clock.advanceAsync(3000)

      expect(bar()).toHaveAttribute('aria-valuenow', '33')
    })

    it('does not move while paused', async () => {
      const { services } = await playing({ ...song, isPlaying: false })

      await services.clock.advanceAsync(3000)

      expect(bar()).toHaveAttribute('aria-valuenow', '30')
    })

    it('resyncs to Spotify on each poll', async () => {
      const { services } = await playing()

      services.spotify.setPlayback({ ...song, progressMs: 90_000 })
      await services.clock.advanceAsync(5000)

      expect(bar()).toHaveAttribute('aria-valuenow', '90')
    })

    it('stops at the end of the track', async () => {
      const { services } = await playing({ ...song, progressMs: 118_000 })

      await services.clock.advanceAsync(4000)

      expect(bar()).toHaveAttribute('aria-valuenow', '120')
    })
  })

  describe('controls', () => {
    it('pause then play call pause and resume, and the button flips at once', async () => {
      const { user, services } = await playing()

      await user.click(screen.getByRole('button', { name: 'Pause' }))
      expect(services.spotify.commands('pause')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Play' }))
      expect(services.spotify.commands('resume')).toHaveLength(1)
      expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
    })

    it('previous and next call previous and next, then show the new track', async () => {
      const { user, services } = await playing()

      services.spotify.setPlayback({ ...song, track: 'So What', progressMs: 0 })
      await user.click(screen.getByRole('button', { name: 'Next track' }))
      await services.clock.advanceAsync(1000)
      expect(services.spotify.commands('next')).toHaveLength(1)
      expect(widget()).toHaveTextContent('So What')

      await user.click(screen.getByRole('button', { name: 'Previous track' }))
      expect(services.spotify.commands('previous')).toHaveLength(1)
    })
  })

  describe('with nothing playing', () => {
    it('shows the selected playlist, and play starts it through Spotify', async () => {
      const { user, services } = await playing(null)
      expect(widget()).toHaveTextContent('Road trip')

      await user.click(screen.getByRole('button', { name: 'Next playlist' }))
      await user.click(screen.getByRole('button', { name: 'Play' }))

      expect(services.spotify.commands('playPlaylist')).toEqual([[focus.id]])
      expect(services.opener.opened).toEqual([])
    })

    it('opens the playlist link when Spotify has no active device', async () => {
      const { user, services } = await playing(null)

      services.spotify.failNext('no-active-device')
      await user.click(screen.getByRole('button', { name: 'Play' }))

      expect(services.opener.opened).toEqual([`https://open.spotify.com/playlist/${roadTrip.id}`])
    })

    it('opens the playlist link when a control finds no active device', async () => {
      const { user, services } = await playing()

      services.spotify.failNext('no-active-device')
      await user.click(screen.getByRole('button', { name: 'Next track' }))

      expect(services.opener.opened).toEqual([`https://open.spotify.com/playlist/${roadTrip.id}`])
    })
  })

  describe('errors', () => {
    it('Premium required: back to the playlist chooser, with a notice in settings', async () => {
      const { user, services } = await playing()

      services.spotify.failNext('premium-required')
      await user.click(screen.getByRole('button', { name: 'Pause' }))

      expect(widget()).toHaveTextContent('Road trip')
      expect(screen.getByRole('button', { name: 'Next playlist' })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Settings' }))
      await user.click(screen.getByRole('tab', { name: 'Spotify' }))
      expect(screen.getByRole('alert')).toHaveTextContent('Spotify Premium needed for controls')
    })

    it('Premium required: the chooser no longer polls, and Connect again clears it', async () => {
      const { user, services } = await playing()
      services.spotify.failNext('premium-required')
      await user.click(screen.getByRole('button', { name: 'Pause' }))
      const before = services.spotify.commands('getPlayback').length

      await services.clock.advanceAsync(15_000)
      expect(services.spotify.commands('getPlayback')).toHaveLength(before)

      await user.click(screen.getByRole('button', { name: 'Settings' }))
      await user.click(screen.getByRole('tab', { name: 'Spotify' }))
      await user.click(screen.getByRole('button', { name: 'Disconnect' }))
      await user.click(screen.getByRole('button', { name: 'Connect' }))
      expect(screen.queryByText('Spotify Premium needed for controls')).not.toBeInTheDocument()
    })

    it('a failed poll keeps the real player on screen with the last track', async () => {
      const { services } = await playing()

      services.spotify.failNext('network')
      await services.clock.advanceAsync(5000)

      expect(widget()).toHaveTextContent('Blue in Green')
      expect(widget()).toHaveTextContent('Miles Davis')
      expect(screen.getByRole('img', { name: 'Album art' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Next playlist' })).not.toBeInTheDocument()
    })

    it('while offline the bar keeps advancing, stops at the track end, and polling goes on', async () => {
      const { services } = await playing({ ...song, progressMs: 100_000 })

      services.spotify.failNext('network')
      services.spotify.failNext('network')
      await services.clock.advanceAsync(5000)
      expect(bar()).toHaveAttribute('aria-valuenow', '105')
      await services.clock.advanceAsync(5000)
      expect(bar()).toHaveAttribute('aria-valuenow', '110')
      expect(services.spotify.commands('getPlayback')).toHaveLength(3)

      services.spotify.failNext('network')
      await services.clock.advanceAsync(15_000)
      expect(bar()).toHaveAttribute('aria-valuenow', '120')
    })

    it('the next good poll after a failure resyncs the player', async () => {
      const { services } = await playing()

      services.spotify.failNext('network')
      await services.clock.advanceAsync(5000)
      services.spotify.setPlayback({ ...song, track: 'So What', progressMs: 10_000 })
      await services.clock.advanceAsync(5000)

      expect(widget()).toHaveTextContent('So What')
      expect(bar()).toHaveAttribute('aria-valuenow', '10')
    })

    it('says it is offline while polls fail, and stops saying so once one works', async () => {
      const { services } = await playing()
      expect(widget()).not.toHaveTextContent('Offline')

      services.spotify.failNext('network')
      await services.clock.advanceAsync(5000)
      expect(widget()).toHaveTextContent('Offline')

      await services.clock.advanceAsync(5000)
      expect(widget()).not.toHaveTextContent('Offline')
    })

    it('a network error on a command keeps the real player and puts the play/pause button back', async () => {
      const { user, services } = await playing()

      services.spotify.failNext('network')
      await user.click(screen.getByRole('button', { name: 'Pause' }))

      expect(widget()).toHaveTextContent('Blue in Green')
      expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Next playlist' })).not.toBeInTheDocument()
    })

    it('a network error on next keeps the real player and the same track', async () => {
      const { user, services } = await playing()

      services.spotify.failNext('network')
      await user.click(screen.getByRole('button', { name: 'Next track' }))

      expect(widget()).toHaveTextContent('Blue in Green')
      expect(screen.getByRole('button', { name: 'Next track' })).toBeInTheDocument()
    })

    it('a failed play keeps a paused track paused on screen', async () => {
      const { user, services } = await playing({ ...song, isPlaying: false })

      services.spotify.failNext('network')
      await user.click(screen.getByRole('button', { name: 'Play' }))

      expect(widget()).toHaveTextContent('Blue in Green')
      expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument()
    })

    it('losing the connection (not-connected) still goes back to the chooser', async () => {
      const { services } = await playing()

      services.spotify.failNext('not-connected')
      await services.clock.advanceAsync(5000)

      expect(screen.getByRole('button', { name: 'Next playlist' })).toBeInTheDocument()
    })

    it('disconnecting returns to the chooser and stops polling', async () => {
      const { services } = await playing()

      await services.spotify.setConnection('disconnected')
      const polls = services.spotify.commands('getPlayback').length
      await services.clock.advanceAsync(20_000)

      expect(screen.getByRole('button', { name: 'Next playlist' })).toBeInTheDocument()
      expect(services.spotify.commands('getPlayback')).toHaveLength(polls)
    })
  })

  describe('polling', () => {
    it('polls about every 5 seconds', async () => {
      const { services } = await playing()
      expect(services.spotify.commands('getPlayback')).toHaveLength(1)

      await services.clock.advanceAsync(5000)
      expect(services.spotify.commands('getPlayback')).toHaveLength(2)
      await services.clock.advanceAsync(5000)
      expect(services.spotify.commands('getPlayback')).toHaveLength(3)
    })

    it('stops while the app is hidden and polls again as soon as it is visible', async () => {
      const { services } = await playing()

      services.screen.setVisible(false)
      const polls = services.spotify.commands('getPlayback').length
      await services.clock.advanceAsync(30_000)
      expect(services.spotify.commands('getPlayback')).toHaveLength(polls)

      services.spotify.setPlayback({ ...song, track: 'So What' })
      services.screen.setVisible(true)
      await services.clock.advanceAsync(0)
      expect(services.spotify.commands('getPlayback')).toHaveLength(polls + 1)
      expect(widget()).toHaveTextContent('So What')
    })

    it('does not poll when Spotify is not connected', async () => {
      const { services } = renderApp({ storage: storage() })

      await services.clock.advanceAsync(20_000)

      expect(services.spotify.calls).toEqual([])
    })

    it('starts polling when Spotify becomes connected', async () => {
      const { services } = renderApp({ storage: storage() })
      services.spotify.setPlayback(song)

      await services.spotify.setConnection('connected')
      await services.clock.advanceAsync(0)

      expect(widget()).toHaveTextContent('Blue in Green')
    })
  })
})
