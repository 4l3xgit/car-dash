import { formatTime } from './format'
import { useNow } from './useNow'
import { useWeather } from './useWeather'
import { nextHours, rainWarning } from './weather'
import { type WeatherIconKind, describeWeather } from './weatherCodes'

const degrees = (c: number) => `${Math.round(c) || 0}°`

function Icon({ kind, label }: { kind: WeatherIconKind; label: string }) {
  return (
    <svg
      className={`wx-icon wx-${kind}`}
      viewBox="0 0 32 32"
      role="img"
      aria-label={label}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(kind === 'clear' || kind === 'partly') && (
        <g transform={kind === 'partly' ? 'translate(-3 -4) scale(0.8)' : undefined}>
          <circle cx="16" cy="16" r="5.5" />
          <path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8" />
        </g>
      )}
      {kind !== 'clear' && (
        <path d="M9 24h14a5 5 0 0 0 .6-9.96A7 7 0 0 0 10 12.5 5.8 5.8 0 0 0 9 24z" />
      )}
      {kind === 'fog' && <path d="M7 28h18" />}
      {kind === 'rain' && <path d="M12 27l-1.5 3M18 27l-1.5 3M24 27l-1.5 3" />}
      {kind === 'snow' && <path d="M12 28h.01M18 28h.01M24 28h.01M15 30h.01M21 30h.01" strokeWidth="3.4" />}
      {kind === 'storm' && <path d="M17 24l-3 5h4l-2 4" />}
    </svg>
  )
}

/** Current weather, the next 2 hours and a rain warning, for where the car is. */
export function WeatherTile() {
  const now = useNow()
  const { position, last, failed } = useWeather()

  let body
  if (position === 'denied') {
    body = <p className="wx-message">Weather needs your location</p>
  } else if (!last) {
    body = <p className="wx-message">{position === 'unknown' ? 'Waiting for location…' : failed ? 'Weather unavailable' : 'Loading weather…'}</p>
  } else {
    const { forecast } = last
    const current = describeWeather(forecast.current.weatherCode)
    const warning = rainWarning(forecast, now)
    body = (
      <>
        <div className="wx-now">
          <Icon kind={current.icon} label={current.label} />
          <div className="num wx-temp">{degrees(forecast.current.temperatureC)}C</div>
          <div className="wx-cond">{current.label}</div>
        </div>
        {warning && <div className="wx-warning">{warning}</div>}
        <ul className="wx-next" aria-label="Next 2 hours">
          {nextHours(forecast, now).map((h) => {
            const d = describeWeather(h.weatherCode)
            return (
              <li key={h.time}>
                <span className="lbl">{formatTime(h.time)}</span>
                <Icon kind={d.icon} label={d.label} />
                <span className="num">{degrees(h.temperatureC)}</span>
              </li>
            )
          })}
        </ul>
        {failed && <div className="lbl wx-updated">updated {formatTime(last.fetchedAt)}</div>}
      </>
    )
  }

  return (
    <section className="tile weather-tile" aria-label="Weather">
      {body}
    </section>
  )
}
