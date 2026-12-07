import { type RenderResult, render } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { App } from '../App'
import { type FakeServices, createFakeServices } from './fakes'

export interface RenderedApp extends RenderResult {
  /** The fakes the app was rendered with: drive them, assert on them. */
  services: FakeServices
  /** A user-event instance: `await user.click(...)`. */
  user: UserEvent
}

/**
 * Render the whole app with fake Services. Override any fake to pre-configure
 * it: `renderApp({ storage: new FakeStorage().seed({ theme: 'night' }) })`.
 * This is the single entry point for every test.
 */
export function renderApp(overrides: Partial<FakeServices> = {}): RenderedApp {
  const services = createFakeServices(overrides)
  const user = userEvent.setup()
  const result = render(<App services={services} />)
  return { ...result, services, user }
}
