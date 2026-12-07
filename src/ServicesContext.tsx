import { createContext, useContext } from 'react'
import type { Services } from './services/types'

const ServicesContext = createContext<Services | null>(null)

export const ServicesProvider = ServicesContext.Provider

/** The one way components reach the outside world. */
export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside <App services={...}>')
  return services
}
