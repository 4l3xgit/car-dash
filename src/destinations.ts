import type { Destination, IconName } from './storage/document'

/** The Navigate page shows at most this many places. */
export const MAX_DESTINATIONS = 6

/** Waze's universal link: opens the Waze app (or its site). */
export const WAZE_URL = 'https://waze.com/ul'

/** Opens Waze already navigating to the place's exact coordinates. */
export function wazeUrlFor(place: Pick<Destination, 'lat' | 'lng'>): string {
  return `${WAZE_URL}?ll=${place.lat},${place.lng}&navigate=yes`
}

/** The icons a place can have, in the order the picker shows them. */
export const PLACE_ICONS: { name: IconName; label: string }[] = [
  { name: 'home', label: 'Home' },
  { name: 'work', label: 'Work' },
  { name: 'heart', label: 'Heart' },
  { name: 'gym', label: 'Gym' },
  { name: 'fuel', label: 'Fuel' },
  { name: 'pin', label: 'Pin' },
]

/** What a place is called on screen: its name, or the short address if it has none. */
export function placeLabel(place: Pick<Destination, 'name' | 'address'>): string {
  return place.name || shortAddress(place.address)
}

/** An id no other saved place has: places are tracked by id, so renames and reordering keep each one's identity. */
export function nextDestinationId(places: Pick<Destination, 'id'>[]): string {
  const highest = places.reduce((most, p) => Math.max(most, Number(p.id.slice(1)) || 0), 0)
  return `d${highest + 1}`
}

/** Geocoder labels are long ("12 Rue de Rivoli, Paris, Île-de-France, France"); keep the first two parts. */
export function shortAddress(address: string): string {
  return address
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ')
}
