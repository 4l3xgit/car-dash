import { usePlayer } from '../player/PlayerProvider'
import { useSpotifyConnection } from '../player/useSpotifyConnection'
import { useServices } from '../ServicesContext'
import type { ConnectProblem } from '../services/types'

const PROBLEMS: Record<ConnectProblem, string> = {
  'no-verifier':
    'The sign-in was started in a different browser than this one, so it could not finish. Press Connect again.',
  'state-mismatch': 'The sign-in did not match the one that was started. Try again.',
  denied: 'Spotify was not allowed to connect. Try again and tap Agree.',
  failed: 'Spotify sign-in could not finish. Check the connection and try again.',
}

/** Connect to Spotify (needed for the real player), see the status, and disconnect. */
export function SpotifySection() {
  const { spotify } = useServices()
  const { status, problem } = useSpotifyConnection()
  const { premiumRequired } = usePlayer()
  const connected = status === 'connected'

  return (
    <div className="spotify-section">
      <p role="status" aria-label="Spotify status" className="spotify-status">
        {connected ? 'Connected' : 'Not connected'}
      </p>
      <p className="lbl">
        {connected
          ? 'The player on the dashboard shows what is playing and controls it.'
          : 'Connect to see what is playing and control it from the dashboard. Needs Spotify Premium.'}
      </p>
      {problem && (
        <p role="alert" className="form-error">
          {PROBLEMS[problem]}
        </p>
      )}
      {connected && premiumRequired && (
        <p role="alert" className="form-error">
          Spotify Premium needed for controls
        </p>
      )}
      {connected ? (
        <button type="button" onClick={() => void spotify.disconnect()}>
          Disconnect
        </button>
      ) : (
        <button type="button" className="spot-button" onClick={() => void spotify.connect().catch(() => {})}>
          Connect
        </button>
      )}
    </div>
  )
}
