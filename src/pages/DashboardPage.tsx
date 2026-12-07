import { SpotifyIcon, WazeIcon } from '../BrandIcons'
import { WAZE_URL } from '../destinations'
import { formatDate, formatTime } from '../format'
import { PlayerWidget } from '../player/PlayerWidget'
import { SPOTIFY_URL } from '../playlists'
import { useServices } from '../ServicesContext'
import { SpeedGauge } from '../SpeedGauge'
import { TripTimer } from '../TripTimer'
import { useNow } from '../useNow'
import { WeatherTile } from '../WeatherTile'

export function DashboardPage() {
  const now = useNow()
  const { opener } = useServices()
  return (
    <div className="dashboard">
      <section className="tile clock-tile">
        <div className="lbl">{formatDate(now)}</div>
        <div className="num clock">{formatTime(now)}</div>
        <TripTimer />
      </section>
      <div className="centre-column">
        <SpeedGauge />
        <div className="launch-row">
          <button type="button" className="launch-button waze-button" aria-label="Waze" onClick={() => opener.open(WAZE_URL)}>
            <WazeIcon />
          </button>
          <button type="button" className="launch-button spot-button" aria-label="Spotify" onClick={() => opener.open(SPOTIFY_URL)}>
            <SpotifyIcon />
          </button>
        </div>
      </div>
      <div className="right-column">
        <WeatherTile />
        <PlayerWidget />
      </div>
    </div>
  )
}
