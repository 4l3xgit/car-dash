import { useEffect, useState } from 'react'
import { useServices } from '../ServicesContext'
import type { ConnectProblem, Spotify, SpotifyStatus } from '../services/types'

export interface SpotifyConnection {
  status: SpotifyStatus
  /** Why the last Connect did not finish, or null. */
  problem: ConnectProblem | null
}

const read = (spotify: Spotify): SpotifyConnection => ({
  status: spotify.status(),
  problem: spotify.connectProblem(),
})

/** The Spotify connection as the service reports it, kept up to date. */
export function useSpotifyConnection(): SpotifyConnection {
  const { spotify } = useServices()
  const [connection, setConnection] = useState(() => read(spotify))
  useEffect(() => {
    setConnection(read(spotify))
    return spotify.onStatusChange(() => setConnection(read(spotify)))
  }, [spotify])
  return connection
}
