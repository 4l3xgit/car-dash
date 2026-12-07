import type { Forecast, Storage } from '../services/types'

/**
 * The saved settings document: one JSON blob in device storage.
 *
 * Versioning: `version` is bumped whenever the shape changes. To change the
 * shape, bump CURRENT_VERSION, add a step to MIGRATIONS (from version N to
 * N+1) and add the new default to `defaultDocument`. Unknown or corrupt data
 * never throws: it falls back to defaults. Documents from a newer app version
 * are also replaced by defaults (the old app can't understand them).
 */
export const CURRENT_VERSION = 2

export type IconName = 'home' | 'work' | 'heart' | 'gym' | 'fuel' | 'pin'

export interface Destination {
  /** Stable identity ("d1", "d2"...), never reused while the place exists. */
  id: string
  name: string
  icon: IconName
  address: string
  lat: number
  lng: number
}

export interface SavedPlaylist {
  name: string
  /** Spotify playlist ID. */
  id: string
}

export type TripState = { state: 'waiting' } | { state: 'running'; startedAt: number }

export interface SavedDocument {
  version: typeof CURRENT_VERSION
  destinations: Destination[]
  playlists: SavedPlaylist[]
  /** Spotify playlist ID of the playlist shown in the player widget. */
  selectedPlaylistId: string | null
  theme: 'auto' | 'day' | 'night'
  trip: TripState
  lastWeather: { fetchedAt: number; forecast: Forecast } | null
  lastPosition: { lat: number; lng: number } | null
  /** The app has shown its location explanation and the driver tapped Allow, so later starts watch at once. */
  locationAsked: boolean
  spotifyTokens: { accessToken: string; refreshToken: string; expiresAt: number } | null
}

export function defaultDocument(): SavedDocument {
  return {
    version: CURRENT_VERSION,
    destinations: [],
    playlists: [],
    selectedPlaylistId: null,
    theme: 'auto',
    trip: { state: 'waiting' },
    lastWeather: null,
    lastPosition: null,
    locationAsked: false,
    spotifyTokens: null,
  }
}

/** Steps that upgrade a stored document from version N (the key) to N+1. */
const MIGRATIONS: Record<number, (doc: Record<string, unknown>) => Record<string, unknown>> = {
  // 1 -> 2: saved places got an id.
  1: (doc) =>
    Array.isArray(doc.destinations)
      ? { ...doc, destinations: doc.destinations.map((place, i) => ({ ...place, id: `d${i + 1}` })) }
      : doc,
}

/** Parse and migrate a raw stored document. Never throws. */
export function parseDocument(raw: string | null): SavedDocument {
  if (raw === null) return defaultDocument()
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return defaultDocument()
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return defaultDocument()
  let doc = data as Record<string, unknown>
  let version = doc.version
  if (typeof version !== 'number' || version < 1 || version > CURRENT_VERSION) return defaultDocument()
  while (version < CURRENT_VERSION) {
    const step = MIGRATIONS[version]
    if (!step) return defaultDocument()
    doc = step(doc)
    version += 1
  }
  // Fill in anything missing with defaults so later code can rely on the shape.
  return { ...defaultDocument(), ...doc, version: CURRENT_VERSION } as SavedDocument
}

export function loadDocument(storage: Storage): SavedDocument {
  return parseDocument(storage.read())
}

export function saveDocument(storage: Storage, doc: SavedDocument): void {
  storage.write(JSON.stringify(doc))
}

/**
 * Change part of the saved document. Re-reads storage first and applies the
 * patch to that, so a write never replaces newer changes with a stale copy
 * held in memory. Always save through this (or `useSavedDocument`), never
 * `saveDocument` with a document read earlier.
 */
export function updateDocument(
  storage: Storage,
  patch: Partial<SavedDocument> | ((current: SavedDocument) => Partial<SavedDocument>),
): SavedDocument {
  const current = loadDocument(storage)
  const next = { ...current, ...(typeof patch === 'function' ? patch(current) : patch) }
  saveDocument(storage, next)
  return next
}
