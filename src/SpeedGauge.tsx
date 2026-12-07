import { useLocationState } from './LocationContext'
import { GAUGE_MAX_KMH, gaugeFill, toCompass, toKmh } from './speed'

const SIZE = 240
const STROKE = 20
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** The dial covers three quarters of the circle, opening at the bottom. */
const SWEEP = 0.75

/** Round 0-180 km/h gauge with the speed large in the middle and the compass heading beside it. */
export function SpeedGauge() {
  const { fix, denied, lastHeading, asked, allow } = useLocationState()
  const kmh = toKmh(fix?.speed ?? null)
  const fill = gaugeFill(kmh)
  const heading = denied ? null : toCompass(lastHeading)

  return (
    <div className="speedo">
      {/* The box takes whatever height is left in the column; the dial is the biggest square that fits it. */}
      <div className="dial-box">
        <div className="dial">
          <div
            className="gauge"
            role="meter"
            aria-label="Speed"
            aria-valuemin={0}
            aria-valuemax={GAUGE_MAX_KMH}
            aria-valuenow={kmh === null ? undefined : Math.min(kmh, GAUGE_MAX_KMH)}
            aria-valuetext={kmh === null ? 'No speed' : `${kmh} km/h`}
          >
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
              <circle className="gauge-track" {...arc(SWEEP)} />
              {fill > 0 && <circle className="gauge-fill" {...arc(SWEEP * fill)} />}
            </svg>
            <div className="gauge-read">
              <div className="num gauge-speed">{kmh === null ? '--' : kmh}</div>
              <div className="lbl">km/h</div>
            </div>
          </div>
          <div className="heading" role="group" aria-label="Heading">
            <span className="num heading-point">{heading ?? '--'}</span>
          </div>
        </div>
        {!asked && (
          <div className="location-ask">
            <p>Speed, heading and weather use your location</p>
            <button type="button" className="allow-location" onClick={allow}>
              Allow location
            </button>
          </div>
        )}
      </div>
      {denied && <p className="note">Location is off, so speed and heading are not available.</p>}
    </div>
  )
}

/** SVG circle props that draw `portion` (0 to 1) of the full circle, starting at the lower left. */
function arc(portion: number) {
  return {
    cx: SIZE / 2,
    cy: SIZE / 2,
    r: RADIUS,
    fill: 'none',
    strokeWidth: STROKE,
    strokeLinecap: 'round' as const,
    strokeDasharray: `${CIRCUMFERENCE * portion} ${CIRCUMFERENCE}`,
    // Rotate so the gap sits at the bottom: 135 degrees clockwise from 3 o'clock.
    transform: `rotate(135 ${SIZE / 2} ${SIZE / 2})`,
  }
}
