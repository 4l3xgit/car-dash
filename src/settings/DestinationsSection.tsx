import { type FormEvent, useRef, useState } from 'react'
import { PlaceIcon } from '../PlaceIcon'
import { useServices } from '../ServicesContext'
import { MAX_DESTINATIONS, PLACE_ICONS, moveItem, shortAddress } from '../destinations'
import { throttledSearch } from '../geocoding'
import type { GeocodeCandidate } from '../services/types'
import type { Destination, IconName } from '../storage/document'
import { useSavedDocument } from '../storage/useSavedDocument'

/** Settings > Destinations: add a place by address search, then rename, re-icon, reorder and delete. */
export function DestinationsSection() {
  const { document, update } = useSavedDocument()
  const places = document.destinations
  const full = places.length >= MAX_DESTINATIONS

  const change = (index: number, patch: Partial<Destination>) =>
    update((current) => ({
      destinations: current.destinations.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    }))
  const move = (from: number, to: number) =>
    update((current) => ({ destinations: moveItem(current.destinations, from, to) }))
  const remove = (index: number) =>
    update((current) => ({ destinations: current.destinations.filter((_, i) => i !== index) }))

  return (
    <div className="destinations">
      {full ? (
        <p className="limit-message" role="status">
          {MAX_DESTINATIONS} places is the most the Navigate page can show. Delete one to add another.
        </p>
      ) : (
        <AddPlace
          onSave={(place) =>
            update((current) =>
              current.destinations.length >= MAX_DESTINATIONS
                ? {}
                : { destinations: [...current.destinations, place] },
            )
          }
        />
      )}

      {places.length > 0 && (
        <ul className="saved-places" aria-label="Saved places">
          {places.map((place, i) => {
            const label = place.name || shortAddress(place.address)
            return (
              <li key={i} className="saved-place" aria-label={label}>
                <div className="saved-place-head">
                  <input
                    type="text"
                    className="text-input"
                    aria-label={`Name of ${label}`}
                    value={place.name}
                    onChange={(e) => change(i, { name: e.target.value })}
                  />
                  <button type="button" aria-label={`Move ${label} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${label} down`}
                    disabled={i === places.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    ↓
                  </button>
                  <button type="button" className="delete-button" aria-label={`Delete ${label}`} onClick={() => remove(i)}>
                    Delete
                  </button>
                </div>
                <div className="lbl saved-place-address">{place.address}</div>
                <IconPicker label={`Icon of ${label}`} value={place.icon} onChange={(icon) => change(i, { icon })} />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function IconPicker({ label, value, onChange }: { label: string; value: IconName; onChange: (icon: IconName) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="icon-picker">
      {PLACE_ICONS.map((icon) => (
        <button
          key={icon.name}
          type="button"
          role="radio"
          aria-label={icon.label}
          aria-checked={value === icon.name}
          className="icon-choice"
          onClick={() => onChange(icon.name)}
        >
          <PlaceIcon name={icon.name} />
        </button>
      ))}
    </div>
  )
}

type SearchState = 'idle' | 'searching' | 'done' | 'failed'

function AddPlace({ onSave }: { onSave: (place: Destination) => void }) {
  const { geocoder, clock } = useServices()
  const [query, setQuery] = useState('')
  const [state, setState] = useState<SearchState>('idle')
  const [results, setResults] = useState<GeocodeCandidate[]>([])
  const [picked, setPicked] = useState<GeocodeCandidate | null>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState<IconName>('pin')
  // Only the latest search may fill in the results.
  const latest = useRef(0)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = query.trim()
    if (!text || state === 'searching') return
    const id = ++latest.current
    setState('searching')
    setPicked(null)
    throttledSearch(geocoder, clock)(text).then(
      (found) => {
        if (id !== latest.current) return
        setResults(found)
        setState('done')
      },
      () => {
        if (id !== latest.current) return
        setResults([])
        setState('failed')
      },
    )
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (!picked || !name.trim()) return
    onSave({ name: name.trim(), icon, address: picked.label, lat: picked.lat, lng: picked.lng })
    latest.current += 1
    setQuery('')
    setState('idle')
    setResults([])
    setPicked(null)
    setName('')
    setIcon('pin')
  }

  return (
    <div className="add-place">
      <form onSubmit={submit} className="search-form">
        <input
          type="text"
          className="text-input"
          aria-label="Address"
          placeholder="Type an address"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="search-button" disabled={state === 'searching'}>
          Search
        </button>
      </form>

      {state === 'searching' && <p className="lbl">Searching…</p>}
      {state === 'failed' && <p className="lbl">Search failed. Check your connection and try again.</p>}
      {state === 'done' && results.length === 0 && <p className="lbl">No places found. Try a fuller address.</p>}

      {!picked && results.length > 0 && (
        <ul className="candidates" aria-label="Search results">
          {results.map((c, i) => (
            <li key={i}>
              <button
                type="button"
                className="candidate"
                onClick={() => {
                  setPicked(c)
                  setName('')
                }}
              >
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      )}

      {picked && (
        <form onSubmit={save} className="name-form">
          <p className="picked-address">{picked.label}</p>
          <input
            type="text"
            className="text-input"
            aria-label="Name"
            placeholder="Name, e.g. Home"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <IconPicker label="Icon" value={icon} onChange={setIcon} />
          <div className="name-form-actions">
            <button type="submit" className="save-button" disabled={!name.trim()}>
              Save place
            </button>
            <button type="button" onClick={() => setPicked(null)}>
              Choose another result
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
