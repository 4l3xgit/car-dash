import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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

describe('settings sections', () => {
  it('can be opened straight at a named section', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('tab', { name: 'Navigate' }))

    await user.click(screen.getByRole('button', { name: 'Edit places' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Destinations', selected: true })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Address' })).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Theme' })).not.toBeInTheDocument()
  })

  it('lets the driver switch between sections', async () => {
    const { user } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Settings' }))

    await user.click(screen.getByRole('tab', { name: 'Destinations' }))

    expect(screen.getByRole('textbox', { name: 'Address' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Theme', selected: false })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Theme' }))

    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Address' })).not.toBeInTheDocument()
  })
})
