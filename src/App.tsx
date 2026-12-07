import { LocationProvider } from './LocationContext'
import { Pager } from './Pager'
import { ServicesProvider } from './ServicesContext'
import type { Services } from './services/types'
import { SavedDocumentProvider } from './storage/SavedDocumentProvider'
import { useKeepAwake } from './useKeepAwake'

function Shell() {
  useKeepAwake()
  return <Pager />
}

export function App({ services }: { services: Services }) {
  return (
    <ServicesProvider value={services}>
      <SavedDocumentProvider>
        <LocationProvider>
          <Shell />
        </LocationProvider>
      </SavedDocumentProvider>
    </ServicesProvider>
  )
}
