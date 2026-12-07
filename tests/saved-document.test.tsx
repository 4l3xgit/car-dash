import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ServicesProvider } from '../src/ServicesContext'
import { SavedDocumentProvider } from '../src/storage/SavedDocumentProvider'
import { useSavedDocument } from '../src/storage/useSavedDocument'
import { FakeStorage, createFakeServices } from '../src/testing/fakes'

// Nothing in the app shows the saved document to two places yet, so this
// tiny harness stands in for two consumers (say Settings and the theme).
function Writer() {
  const { update } = useSavedDocument()
  return (
    <button type="button" onClick={() => update({ theme: 'night' })}>
      Choose night
    </button>
  )
}

function Reader() {
  const { document } = useSavedDocument()
  return <p>Theme is {document.theme}</p>
}

function renderHarness(storage: FakeStorage) {
  const services = createFakeServices({ storage })
  render(
    <ServicesProvider value={services}>
      <SavedDocumentProvider>
        <Writer />
        <Reader />
      </SavedDocumentProvider>
    </ServicesProvider>,
  )
  return services
}

describe('saved document shared across the app', () => {
  it('shows one consumer the changes another consumer saves', async () => {
    const services = renderHarness(new FakeStorage().seed({ theme: 'auto' }))
    expect(screen.getByText('Theme is auto')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Choose night' }))

    expect(screen.getByText('Theme is night')).toBeInTheDocument()
    expect(services.storage.document().theme).toBe('night')
  })

  it('keeps changes made in storage by someone else when saving', async () => {
    const services = renderHarness(new FakeStorage().seed({ theme: 'auto' }))
    services.storage.seed({ theme: 'auto', selectedPlaylistId: 'p9' })

    await userEvent.click(screen.getByRole('button', { name: 'Choose night' }))

    expect(services.storage.document()).toMatchObject({ theme: 'night', selectedPlaylistId: 'p9' })
  })
})
