import type { GeocodeCandidate, Geocoder } from '../types'

/**
 * OpenStreetMap Nominatim search. Thin on purpose: the app searches on submit
 * only and spaces its requests 1 s apart (see `src/geocoding.ts`), as
 * Nominatim's usage policy asks.
 */
const URL = 'https://nominatim.openstreetmap.org/search'

interface NominatimPlace {
  display_name: string
  lat: string
  lon: string
}

export const realGeocoder: Geocoder = {
  async search(query): Promise<GeocodeCandidate[]> {
    const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '5' })
    const response = await fetch(`${URL}?${params}`)
    if (!response.ok) throw new Error(`Nominatim: HTTP ${response.status}`)
    const places = (await response.json()) as NominatimPlace[]
    return places.map((p) => ({ label: p.display_name, lat: Number(p.lat), lng: Number(p.lon) }))
  },
}
