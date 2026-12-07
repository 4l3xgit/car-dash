/**
 * Sunrise and sunset on the device, no network: the NOAA solar calculator
 * (https://gml.noaa.gov/grad/solcalc/calcdetails.html), accurate to about a
 * minute at the latitudes people drive. Sunrise/sunset is when the sun's
 * centre is 90.833 degrees from the zenith (that includes refraction and the
 * sun's radius).
 */

const DAY_MS = 86_400_000
const RAD = Math.PI / 180
const ZENITH = 90.833 * RAD

interface SunState {
  /** Sun's declination, radians. */
  declination: number
  /** Equation of time, minutes. */
  equationOfTime: number
}

/** The sun's declination and the equation of time at an instant. */
function sunAt(ms: number): SunState {
  const julianDay = ms / DAY_MS + 2440587.5
  const t = (julianDay - 2451545) / 36525 // Julian centuries since J2000
  const meanLong = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360
  const meanAnomaly = 357.52911 + t * (35999.05029 - 0.0001537 * t)
  const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const m = meanAnomaly * RAD
  const centre =
    Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289
  const trueLong = meanLong + centre
  const omega = (125.04 - 1934.136 * t) * RAD
  const apparentLong = (trueLong - 0.00569 - 0.00478 * Math.sin(omega)) * RAD
  const seconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))
  const meanObliquity = 23 + (26 + seconds / 60) / 60
  const obliquity = (meanObliquity + 0.00256 * Math.cos(omega)) * RAD
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLong))
  const y = Math.tan(obliquity / 2) ** 2
  const l0 = meanLong * RAD
  const equationOfTime =
    4 *
    (1 / RAD) *
    (y * Math.sin(2 * l0) -
      2 * eccentricity * Math.sin(m) +
      4 * eccentricity * y * Math.sin(m) * Math.cos(2 * l0) -
      0.5 * y * y * Math.sin(4 * l0) -
      1.25 * eccentricity * eccentricity * Math.sin(2 * m))
  return { declination, equationOfTime }
}

/** Half the day length as an angle (degrees), or `always`/`never` when the sun doesn't set/rise. */
function hourAngle(latRad: number, declination: number): number | 'always' | 'never' {
  const cos = (Math.cos(ZENITH) - Math.sin(latRad) * Math.sin(declination)) / (Math.cos(latRad) * Math.cos(declination))
  if (cos > 1) return 'never' // polar night: the sun stays below the horizon
  if (cos < -1) return 'always' // midnight sun
  return Math.acos(cos) / RAD
}

export interface SunTimes {
  /** Instants (ms since epoch) of sunrise and sunset in the solar day, or null when the sun doesn't rise/set. */
  sunrise: number | null
  sunset: number | null
  /** When there is no sunrise/sunset: whether the sun is up all day. */
  alwaysUp: boolean
}

/**
 * Sunrise and sunset in the solar day containing `ms` at the place: the day
 * that runs midnight to midnight in the place's mean solar time. (Using the
 * device's calendar date would pair the wrong sunrise with the wrong sunset
 * for places far from the device's timezone.)
 */
export function sunTimes(ms: number, lat: number, lng: number): SunTimes {
  const day = Math.floor((ms + (lng / 360) * DAY_MS) / DAY_MS)
  const midnightUtc = day * DAY_MS
  // Minutes after UTC midnight of that solar day for sun at longitude `lng`.
  const at = (sign: 1 | -1, state: SunState, ha: number) =>
    midnightUtc + (720 - 4 * (lng + sign * ha) - state.equationOfTime) * 60_000

  const latRad = lat * RAD
  const noon = midnightUtc + 12 * 3_600_000 - (lng / 360) * DAY_MS
  const first = sunAt(noon)
  const ha = hourAngle(latRad, first.declination)
  if (typeof ha === 'string') return { sunrise: null, sunset: null, alwaysUp: ha === 'always' }

  // Second pass: the sun's position at the first estimates of sunrise and sunset.
  const riseGuess = at(1, first, ha)
  const setGuess = at(-1, first, ha)
  const riseState = sunAt(riseGuess)
  const setState = sunAt(setGuess)
  const riseHa = hourAngle(latRad, riseState.declination)
  const setHa = hourAngle(latRad, setState.declination)
  return {
    sunrise: typeof riseHa === 'number' ? at(1, riseState, riseHa) : riseGuess,
    sunset: typeof setHa === 'number' ? at(-1, setState, setHa) : setGuess,
    alwaysUp: false,
  }
}

/** Is the sun up at this instant and place? */
export function isDaylight(ms: number, lat: number, lng: number): boolean {
  const { sunrise, sunset, alwaysUp } = sunTimes(ms, lat, lng)
  if (sunrise === null || sunset === null) return alwaysUp
  return ms >= sunrise && ms < sunset
}
