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

/** Geocoder labels are long ("12 Rue de Rivoli, Paris, Île-de-France, France"); keep the first two parts. */
export function shortAddress(address: string): string {
  return address
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ')
}

/** A copy of `list` with the item at `from` moved to `to` (unchanged if out of range). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}
