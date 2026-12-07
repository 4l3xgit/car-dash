import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FakeStorage } from '../src/testing/fakes'
import { renderApp } from '../src/testing/renderApp'

const allowButton = () => screen.getByRole('button', { name: 'Allow location' })

describe('asking for location permission', () => {
  it('explains why on page 1 and does not touch location until the driver agrees', () => {
    const { services } = renderApp({ storage: new FakeStorage() })

    expect(screen.getByText('Speed, heading and weather use your location')).toBeInTheDocument()
    expect(allowButton()).toBeInTheDocument()
    expect(services.location.watchCalls).toBe(0)
  })

  it('starts watching when "Allow location" is tapped, and the explanation goes away', async () => {
    const { services, user } = renderApp({ storage: new FakeStorage() })

    await user.click(allowButton())

    expect(services.location.watchCalls).toBe(1)
    expect(screen.queryByRole('button', { name: 'Allow location' })).not.toBeInTheDocument()
    services.location.emitFix({ speed: 10 })
    expect(screen.getByRole('meter', { name: 'Speed' })).toHaveTextContent('36')
  })

  it('does not ask again on later starts, and watches straight away', async () => {
    const storage = new FakeStorage()
    const first = renderApp({ storage })
    await first.user.click(allowButton())
    first.unmount()

    const { services } = renderApp({ storage })

    expect(screen.queryByRole('button', { name: 'Allow location' })).not.toBeInTheDocument()
    expect(services.location.watchCalls).toBe(1)
  })

  it('still asks on the next start if the driver never tapped Allow', () => {
    const storage = new FakeStorage()
    renderApp({ storage }).unmount()

    const { services } = renderApp({ storage })

    expect(allowButton()).toBeInTheDocument()
    expect(services.location.watchCalls).toBe(0)
  })

  it('keeps showing the "location is off" note if the driver then denies in the OS prompt', async () => {
    const { services, user } = renderApp({ storage: new FakeStorage() })

    await user.click(allowButton())
    services.location.deny()

    expect(screen.getByText(/Location is off/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Allow location' })).not.toBeInTheDocument()
  })

  it('remembers that it asked without losing the other saved settings', async () => {
    const storage = new FakeStorage().seed({ theme: 'night', locationAsked: false })
    const { services, user } = renderApp({ storage })

    await user.click(allowButton())

    expect(services.storage.document()).toMatchObject({ theme: 'night', locationAsked: true })
  })
})
