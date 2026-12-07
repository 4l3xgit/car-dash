import { type RenderResult, render } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { App, type AppProps } from '../App'
import { FakeStorage, type FakeServices, createFakeServices } from './fakes'

export interface RenderedApp extends RenderResult {
  /** The fakes the app was rendered with: drive them, assert on them. */
  services: FakeServices
  /** A user-event instance: `await user.click(...)`. */
  user: UserEvent
}

/**
 * Render the whole app with fake Services. Override any fake to pre-configure
 * it: `renderApp({ storage: new FakeStorage().seed({ theme: 'night' }) })`.
 * This is the single entry point for every test. The optional second argument
 * passes the App's test seams (`extraSections`, `inside`).
 */
export function renderApp(
  overrides: Partial<FakeServices> = {},
  options: Omit<AppProps, 'services'> = {},
): RenderedApp {
  // Tests are not about the first-launch location explanation, so by default it was already answered.
  const services = createFakeServices({ storage: new FakeStorage().seed(), ...overrides })
  const user = userEvent.setup()
  const result = render(<App services={services} {...options} />)
  return { ...result, services, user }
}
