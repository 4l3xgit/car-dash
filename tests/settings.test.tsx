import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useSettings } from '../src/settings/SettingsProvider'
import type { SettingsSection } from '../src/settings/sections'
import { renderApp } from '../src/testing/renderApp'

describe('settings screen', () => {
  it('opens from the gear on page 1, says it is for when parked, and goes back', async () => {
    const { user } = renderApp()
    expect(screen.queryByRole('heading', { name: 'Settings' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Settings' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByText(/meant for when parked/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.queryByRole('heading', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument()
  })

  it('has no gear on the other pages', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('tab', { name: 'Navigate' }))
    expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument()
  })

  it('starts with the theme section', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('tab', { name: 'Theme', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
  })
})

// A stand-in for the sections later tickets add (Destinations, Playlists, Spotify).
const extra: SettingsSection[] = [
  { id: 'places', title: 'Places', render: () => <p>The places editor</p> },
  { id: 'lists', title: 'Lists', render: () => <p>The lists editor</p> },
]

function OpenAtLists() {
  const settings = useSettings()
  return (
    <button type="button" onClick={() => settings.open('lists')}>
      Edit lists
    </button>
  )
}

describe('settings sections', () => {
  it('can be opened straight at a named section', async () => {
    const { user } = renderApp({}, { extraSections: extra, inside: <OpenAtLists /> })

    await user.click(screen.getByRole('button', { name: 'Edit lists' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Lists', selected: true })).toBeInTheDocument()
    expect(screen.getByText('The lists editor')).toBeInTheDocument()
    expect(screen.queryByText('The places editor')).not.toBeInTheDocument()
  })

  it('lets the driver switch between sections', async () => {
    const { user } = renderApp({}, { extraSections: extra })
    await user.click(screen.getByRole('button', { name: 'Settings' }))

    await user.click(screen.getByRole('tab', { name: 'Places' }))

    expect(screen.getByText('The places editor')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Theme', selected: false })).toBeInTheDocument()
  })

  it('falls back to the first section for an unknown name', async () => {
    function OpenNowhere() {
      const settings = useSettings()
      return (
        <button type="button" onClick={() => settings.open('nope')}>
          Open nowhere
        </button>
      )
    }
    const { user } = renderApp({}, { inside: <OpenNowhere /> })
    await user.click(screen.getByRole('button', { name: 'Open nowhere' }))
    expect(screen.getByRole('tab', { name: 'Theme', selected: true })).toBeInTheDocument()
  })
})
