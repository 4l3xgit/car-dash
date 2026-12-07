import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../src/testing/renderApp'

const dot = (name: string) => screen.getByRole('tab', { name })

describe('pages', () => {
  it('opens on the Dashboard page', () => {
    renderApp()

    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
    expect(dot('Navigate')).toHaveAttribute('aria-selected', 'false')
    expect(dot('Music')).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByText('08:30')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Navigate' })).not.toBeInTheDocument()
  })

  it('tapping a dot shows that page and marks its dot', async () => {
    const { user } = renderApp()

    await user.click(dot('Navigate'))
    expect(dot('Navigate')).toHaveAttribute('aria-selected', 'true')
    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('heading', { name: 'Navigate' })).toBeInTheDocument()

    await user.click(dot('Music'))
    expect(dot('Music')).toHaveAttribute('aria-selected', 'true')
    expect(dot('Navigate')).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('heading', { name: 'Music' })).toBeInTheDocument()

    await user.click(dot('Dashboard'))
    expect(dot('Dashboard')).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('heading', { name: 'Music' })).not.toBeInTheDocument()
  })
})
