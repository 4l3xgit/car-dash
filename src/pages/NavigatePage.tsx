import { WazeIcon } from '../BrandIcons'
import { useServices } from '../ServicesContext'
import { PlaceIcon } from '../PlaceIcon'
import { WAZE_URL, placeLabel, shortAddress, wazeUrlFor } from '../destinations'
import { useSettings } from '../settings/SettingsProvider'
import { useSavedDocument } from '../storage/useSavedDocument'

/** Page 2: the saved places as big buttons that open Waze already navigating there. */
export function NavigatePage() {
  const { opener } = useServices()
  const settings = useSettings()
  const { document } = useSavedDocument()
  const places = document.destinations

  return (
    <div className="launch-page">
      <header className="page-head">
        <h1>Navigate</h1>
        <div className="page-actions">
          <button type="button" className="waze-button" onClick={() => opener.open(WAZE_URL)}>
            <WazeIcon />
            Open Waze
          </button>
          <button type="button" onClick={() => settings.open('destinations')}>
            Edit places
          </button>
        </div>
      </header>
      {places.length === 0 ? (
        <div className="empty-state">
          <p className="lbl">No places saved yet.</p>
          <button type="button" className="waze-button" onClick={() => settings.open('destinations')}>
            Add a place
          </button>
        </div>
      ) : (
        <div className="place-grid">
          {places.map((place) => (
            <button
              key={place.id}
              type="button"
              className="place-button"
              onClick={() => opener.open(wazeUrlFor(place))}
            >
              <PlaceIcon name={place.icon} />
              <span className="place-text">
                <span className="place-name">{placeLabel(place)}</span>
                <span className="lbl place-address">{shortAddress(place.address)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
