import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { GeocodeCandidate } from '../src/services/types'
import type { Destination } from '../src/storage/document'
import { FakeClock, FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const paris: GeocodeCandidate = { label: '12 Rue de Rivoli, Paris, Île-de-France, France', lat: 48.8566, lng: 2.3522 }
const lyon: GeocodeCandidate = { label: '1 Place Bellecour, Lyon, France', lat: 45.757, lng: 4.832 }

const place = (name: string, n: number): Destination => ({
  id: `d${n}`,
  name,
  icon: 'pin',
  address: `${n} Main Street, Town`,
  lat: n,
  lng: n + 0.5,
})

async function openDestinations(overrides: Parameters<typeof renderApp>[0] = {}) {
  const app = renderApp(overrides)
  await app.user.click(screen.getByRole('button', { name: 'Settings' }))
  await app.user.click(screen.getByRole('tab', { name: 'Destinations' }))
  return app
}

async function search(app: Awaited<ReturnType<typeof openDestinations>>, query: string, found: GeocodeCandidate[]) {
  await app.user.type(screen.getByRole('textbox', { name: 'Address' }), query)
  await app.user.click(screen.getByRole('button', { name: 'Search' }))
  await app.services.geocoder.resolveNext(found)
}

describe('Destinations settings: adding a place', () => {
  it('searches on submit only, then lists the candidates', async () => {
    const app = await openDestinations()
    await app.user.type(screen.getByRole('textbox', { name: 'Address' }), 'Rue de Rivoli')
    expect(app.services.geocoder.calls).toEqual([])

    await app.user.click(screen.getByRole('button', { name: 'Search' }))
    expect(app.services.geocoder.calls).toEqual([['Rue de Rivoli']])
    await app.services.geocoder.resolveNext([paris, lyon])

    expect(screen.getByRole('button', { name: paris.label })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: lyon.label })).toBeInTheDocument()
  })

  it('credits OpenStreetMap under the search, as the address data requires', async () => {
    await openDestinations()

    expect(screen.getByText('© OpenStreetMap contributors')).toBeInTheDocument()
  })

  it('also searches when the driver presses Enter', async () => {
    const app = await openDestinations()
    await app.user.type(screen.getByRole('textbox', { name: 'Address' }), 'Paris{Enter}')
    expect(app.services.geocoder.calls).toEqual([['Paris']])
  })

  it('does not search for an empty address', async () => {
    const app = await openDestinations()
    await app.user.click(screen.getByRole('button', { name: 'Search' }))
    expect(app.services.geocoder.calls).toEqual([])
  })

  it('saves a picked result with a name and an icon', async () => {
    const app = await openDestinations()
    await search(app, 'Rivoli', [paris, lyon])

    await app.user.click(screen.getByRole('button', { name: paris.label }))
    await app.user.type(screen.getByRole('textbox', { name: 'Name' }), 'Home')
    await app.user.click(screen.getByRole('radio', { name: 'Heart' }))
    await app.user.click(screen.getByRole('button', { name: 'Save place' }))

    expect(app.services.storage.document().destinations).toEqual([
      { id: expect.any(String), name: 'Home', icon: 'heart', address: paris.label, lat: paris.lat, lng: paris.lng },
    ])
    expect(within(screen.getByRole('list', { name: 'Saved places' })).getByDisplayValue('Home')).toBeInTheDocument()
    // The form is ready for another search.
    expect(screen.getByRole('textbox', { name: 'Address' })).toHaveValue('')
    expect(screen.queryByRole('button', { name: paris.label })).not.toBeInTheDocument()
  })

  it('needs a name before it saves', async () => {
    const app = await openDestinations()
    await search(app, 'Rivoli', [paris])
    await app.user.click(screen.getByRole('button', { name: paris.label }))

    expect(screen.getByRole('button', { name: 'Save place' })).toBeDisabled()
  })

  it('says so when nothing is found', async () => {
    const app = await openDestinations()
    await search(app, 'Nowhereville', [])
    expect(screen.getByText('No places found. Try a fuller address.')).toBeInTheDocument()
  })

  it('says so when the search fails, and lets the driver try again', async () => {
    const app = await openDestinations()
    await app.user.type(screen.getByRole('textbox', { name: 'Address' }), 'Paris')
    await app.user.click(screen.getByRole('button', { name: 'Search' }))
    await app.services.geocoder.rejectNext()

    expect(screen.getByText('Search failed. Check your connection and try again.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled()
  })

  it('spaces searches at least 1 second apart', async () => {
    const clock = new FakeClock()
    const app = await openDestinations({ clock })
    await search(app, 'Paris', [paris])

    await app.user.click(screen.getByRole('button', { name: 'Search' }))
    // Straight after the first search: the second waits.
    expect(app.services.geocoder.calls).toHaveLength(1)

    await clock.advanceAsync(900)
    expect(app.services.geocoder.calls).toHaveLength(1)
    await clock.advanceAsync(100)
    expect(app.services.geocoder.calls).toHaveLength(2)
  })

  it('does not wait when the last search was over a second ago', async () => {
    const clock = new FakeClock()
    const app = await openDestinations({ clock })
    await search(app, 'Paris', [paris])
    await clock.advanceAsync(1500)

    await app.user.click(screen.getByRole('button', { name: 'Search' }))

    expect(app.services.geocoder.calls).toHaveLength(2)
  })

  it('prevents adding a 7th place, with a clear message', async () => {
    const six = Array.from({ length: 6 }, (_, i) => place(`Place ${i + 1}`, i + 1))
    await openDestinations({ storage: new FakeStorage().seed({ destinations: six }) })

    expect(screen.getByText(/6 places is the most/i)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Address' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Search' })).not.toBeInTheDocument()
  })

  it('allows adding again after deleting one of 6', async () => {
    const six = Array.from({ length: 6 }, (_, i) => place(`Place ${i + 1}`, i + 1))
    const { user } = await openDestinations({ storage: new FakeStorage().seed({ destinations: six }) })

    await user.click(screen.getByRole('button', { name: 'Delete Place 3' }))

    expect(screen.getByRole('textbox', { name: 'Address' })).toBeInTheDocument()
    expect(screen.queryByText(/6 places is the most/i)).not.toBeInTheDocument()
  })
})

describe('Destinations settings: managing places', () => {
  const three = [place('Home', 1), place('Work', 2), place('Gym', 3)]

  it('renames a place', async () => {
    const { user, services } = await openDestinations({ storage: new FakeStorage().seed({ destinations: three }) })

    const field = screen.getByRole('textbox', { name: 'Name of Work' })
    await user.clear(field)
    await user.type(field, 'Office')

    expect(services.storage.document().destinations.map((d) => d.name)).toEqual(['Home', 'Office', 'Gym'])
  })

  it('does not save an empty name: it keeps the old one, says so, and puts it back when the driver leaves the field', async () => {
    const storage = new FakeStorage().seed({ destinations: three })
    const { user, services } = await openDestinations({ storage })

    const field = screen.getByRole('textbox', { name: 'Name of Work' })
    await user.clear(field)

    expect(screen.getByRole('alert')).toHaveTextContent(/name/i)
    expect(services.storage.document().destinations.map((d) => d.name)).toEqual(['Home', 'Work', 'Gym'])

    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Name of Work' })).toHaveValue('Work')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not save a name of only spaces', async () => {
    const { user, services } = await openDestinations({ storage: new FakeStorage().seed({ destinations: three }) })

    const field = screen.getByRole('textbox', { name: 'Name of Work' })
    await user.clear(field)
    await user.type(field, '   ')

    expect(services.storage.document().destinations.map((d) => d.name)).toEqual(['Home', 'Work', 'Gym'])
  })

  it('changes the icon of a place', async () => {
    const { user, services } = await openDestinations({ storage: new FakeStorage().seed({ destinations: three }) })

    const row = screen.getByRole('listitem', { name: 'Gym' })
    await user.click(within(row).getByRole('radio', { name: 'Fuel' }))

    expect(services.storage.document().destinations[2]!.icon).toBe('fuel')
  })

  it('reorders places and shows the new order on the Navigate page, after a re-render', async () => {
    const storage = new FakeStorage().seed({ destinations: three })
    const first = await openDestinations({ storage })
    await first.user.click(screen.getByRole('button', { name: 'Move Gym up' }))
    await first.user.click(screen.getByRole('button', { name: 'Move Home down' }))
    expect(storage.document().destinations.map((d) => d.name)).toEqual(['Gym', 'Home', 'Work'])
    first.unmount()

    const second = renderApp({ storage })
    await second.user.click(screen.getByRole('tab', { name: 'Navigate' }))
    const names = screen
      .getAllByRole('button', { name: /Main Street/ })
      .map((b) => b.textContent)
    expect(names).toEqual(['Gym3 Main Street, Town', 'Home1 Main Street, Town', 'Work2 Main Street, Town'])
  })

  it('cannot move the first place up or the last place down', async () => {
    await openDestinations({ storage: new FakeStorage().seed({ destinations: three }) })
    expect(screen.getByRole('button', { name: 'Move Home up' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Move Gym down' })).toBeDisabled()
  })

  it('deletes a place, and the Navigate page forgets it', async () => {
    const storage = new FakeStorage().seed({ destinations: three })
    const { user, services } = await openDestinations({ storage })

    await user.click(screen.getByRole('button', { name: 'Delete Work' }))

    expect(services.storage.document().destinations.map((d) => d.name)).toEqual(['Home', 'Gym'])
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('tab', { name: 'Navigate' }))
    expect(screen.queryByRole('button', { name: /Work/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Gym/ })).toBeInTheDocument()
  })

  it('shows the Add a place state again after deleting the last place', async () => {
    const { user } = await openDestinations({ storage: new FakeStorage().seed({ destinations: [place('Home', 1)] }) })
    await user.click(screen.getByRole('button', { name: 'Delete Home' }))
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await user.click(screen.getByRole('tab', { name: 'Navigate' }))
    expect(screen.getByRole('button', { name: 'Add a place' })).toBeInTheDocument()
  })
})
