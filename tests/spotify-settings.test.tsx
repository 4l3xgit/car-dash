import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeSpotify } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

async function openSpotifySettings(app: ReturnType<typeof renderApp>) {
  await app.user.click(screen.getByRole('button', { name: 'Settings' }))
  await app.user.click(screen.getByRole('tab', { name: 'Spotify' }))
}

describe('Spotify section in settings', () => {
  it('connects and disconnects, and the status follows', async () => {
    const app = renderApp()
    await openSpotifySettings(app)
    expect(screen.getByRole('status', { name: 'Spotify status' })).toHaveTextContent('Not connected')

    await app.user.click(screen.getByRole('button', { name: 'Connect' }))
    expect(screen.getByRole('status', { name: 'Spotify status' })).toHaveTextContent('Connected')
    expect(screen.queryByRole('button', { name: 'Connect' })).not.toBeInTheDocument()

    await app.user.click(screen.getByRole('button', { name: 'Disconnect' }))
    expect(screen.getByRole('status', { name: 'Spotify status' })).toHaveTextContent('Not connected')
    expect(app.services.spotify.commands('disconnect')).toHaveLength(1)
  })

  it('shows the connection again after the app is re-rendered', async () => {
    const spotify = new FakeSpotify()
    const first = renderApp({ spotify })
    await openSpotifySettings(first)
    await first.user.click(screen.getByRole('button', { name: 'Connect' }))
    first.unmount()

    const second = renderApp({ spotify })
    await openSpotifySettings(second)

    expect(screen.getByRole('status', { name: 'Spotify status' })).toHaveTextContent('Connected')
  })

  it('says so when a sign-in came back but could not be finished, and opens on that section', async () => {
    const app = renderApp()
    await app.services.spotify.setConnectProblem('no-verifier')

    expect(screen.getByRole('tab', { name: 'Spotify', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/started in a different browser/i)
  })

  it('has a message for each way a sign-in can fail', async () => {
    const app = renderApp()
    await openSpotifySettings(app)

    await app.services.spotify.setConnectProblem('state-mismatch')
    expect(screen.getByRole('alert')).toHaveTextContent(/try again/i)
    await app.services.spotify.setConnectProblem('denied')
    expect(screen.getByRole('alert')).toHaveTextContent(/not allowed/i)
    await app.services.spotify.setConnectProblem('failed')
    expect(screen.getByRole('alert')).toHaveTextContent(/could not finish/i)
    await app.user.click(screen.getByRole('button', { name: 'Connect' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
