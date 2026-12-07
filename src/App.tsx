import { LocationProvider } from './LocationContext'
import { Pager } from './Pager'
import { ServicesProvider } from './ServicesContext'
import type { Services } from './services/types'

export function App({ services }: { services: Services }) {
  return (
    <ServicesProvider value={services}>
      <LocationProvider>
        <Pager />
      </LocationProvider>
    </ServicesProvider>
  )
}
