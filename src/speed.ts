/** Top of the gauge, km/h. */
export const GAUGE_MAX_KMH = 180

/** m/s to whole km/h, or null when the device gave no speed. */
export function toKmh(speedMs: number | null): number | null {
  if (speedMs === null || !Number.isFinite(speedMs)) return null
  return Math.max(0, Math.round(speedMs * 3.6))
}

/** How full the gauge is, 0 to 1. Clamped at 180 km/h. */
export function gaugeFill(kmh: number | null): number {
  if (kmh === null) return 0
  return Math.min(kmh, GAUGE_MAX_KMH) / GAUGE_MAX_KMH
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const
export type CompassPoint = (typeof COMPASS)[number]

/** Degrees clockwise from north to one of 8 compass points, or null when unknown. */
export function toCompass(degrees: number | null): CompassPoint | null {
  if (degrees === null || !Number.isFinite(degrees)) return null
  const normalised = ((degrees % 360) + 360) % 360
  return COMPASS[Math.round(normalised / 45) % 8] ?? null
}
