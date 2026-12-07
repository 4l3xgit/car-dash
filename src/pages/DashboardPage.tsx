import { formatDate, formatTime } from '../format'
import { SpeedGauge } from '../SpeedGauge'
import { TripTimer } from '../TripTimer'
import { useNow } from '../useNow'
import { WeatherTile } from '../WeatherTile'

export function DashboardPage() {
  const now = useNow()
  return (
    <div className="dashboard">
      <section className="tile clock-tile">
        <div className="lbl">{formatDate(now)}</div>
        <div className="num clock">{formatTime(now)}</div>
        <TripTimer />
      </section>
      <div className="centre-column">
        <SpeedGauge />
      </div>
      <div className="right-column">
        <WeatherTile />
      </div>
    </div>
  )
}
