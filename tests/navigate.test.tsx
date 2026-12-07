import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Destination } from '../src/storage/document'
import { FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const home: Destination = {
  id: 'd1',
  name: 'Home',
  icon: 'home',
  address: '12 Rue de Rivoli, Paris, Île-de-France, France',
  lat: 48.8566,
  lng: 2.3522,
}
const work: Destination = {
  id: 'd2',
  name: 'Work',
  icon: 'work',
  address: '1 Place Bellecour, Lyon, France',
  lat: 45.757,
  lng: 4.832,
}

async function openNavigate(overrides: Parameters<typeof renderApp>[0] = {}) {
  const app = renderApp(overrides)
  await app.user.click(screen.getByRole('tab', { name: 'Navigate' }))
  return app
}

describe('Navigate page', () => {
  it('shows each saved place as a button with its name and a short address', async () => {
    await openNavigate({ storage: new FakeStorage().seed({ destinations: [home, work] }) })

    const homeButton = screen.getByRole('button', { name: /Home/ })
    expect(within(homeButton).getByText('Home')).toBeInTheDocument()
    expect(within(homeButton).getByText('12 Rue de Rivoli, Paris')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Work/ })).toBeInTheDocument()
  })

  it('opens Waze navigating to the exact coordinates of the tapped place', async () => {
    const { user, services } = await openNavigate({
      storage: new FakeStorage().seed({ destinations: [home, work] }),
    })

    await user.click(screen.getByRole('button', { name: /Work/ }))

    expect(services.opener.opened).toEqual(['https://waze.com/ul?ll=45.757,4.832&navigate=yes'])
  })

  it('has an Open Waze button that opens Waze without a destination', async () => {
    const { user, services } = await openNavigate()

    await user.click(screen.getByRole('button', { name: 'Open Waze' }))

    expect(services.opener.opened).toEqual(['https://waze.com/ul'])
  })

  it('has Edit places, which opens settings at Destinations', async () => {
    const { user } = await openNavigate({ storage: new FakeStorage().seed({ destinations: [home] }) })

    await user.click(screen.getByRole('button', { name: 'Edit places' }))

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Destinations', selected: true })).toBeInTheDocument()
  })

  it('with no places offers Add a place, which opens settings at Destinations', async () => {
    const { user } = await openNavigate()

    await user.click(screen.getByRole('button', { name: 'Add a place' }))

    expect(screen.getByRole('tab', { name: 'Destinations', selected: true })).toBeInTheDocument()
  })

  it('does not offer Add a place once there is a place', async () => {
    await openNavigate({ storage: new FakeStorage().seed({ destinations: [home] }) })
    expect(screen.queryByRole('button', { name: 'Add a place' })).not.toBeInTheDocument()
  })
})

describe('Waze button on page 1', () => {
  it('opens Waze', async () => {
    const { user, services } = renderApp()

    await user.click(screen.getByRole('button', { name: 'Waze' }))

    expect(services.opener.opened).toEqual(['https://waze.com/ul'])
  })
})
