/** Playlist rules: link parsing, the limit, Spotify URLs and the generated cover colours. */

export const MAX_PLAYLISTS = 6

export const SPOTIFY_URL = 'https://open.spotify.com/'

export const playlistUrl = (id: string) => `https://open.spotify.com/playlist/${id}`

export type ParsedLink = { ok: true; id: string } | { ok: false; error: string }

export const NOT_A_PLAYLIST_LINK =
  'That isn’t a Spotify playlist link. In Spotify choose Share, then Copy link, on a playlist.'

const ID = '[A-Za-z0-9]+'
// Optional /intl-xx/ (or /intl-pt-br/) locale prefix before /playlist/<id>.
const PATH = new RegExp(`^/(?:intl-[a-z]{2}(?:-[a-z]{2,4})?/)?playlist/(${ID})/?$`, 'i')
const URI = new RegExp(`^spotify:(?:user:[^:]+:)?playlist:(${ID})$`, 'i')

/** Pull the playlist ID out of a pasted share link or `spotify:playlist:<id>` URI. */
export function parsePlaylistLink(pasted: string): ParsedLink {
  const text = pasted.trim()
  if (!text) return { ok: false, error: 'Paste a Spotify playlist link.' }

  const uri = URI.exec(text)
  if (uri?.[1]) return { ok: true, id: uri[1] }

  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return { ok: false, error: NOT_A_PLAYLIST_LINK }
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.hostname.toLowerCase() !== 'open.spotify.com') {
    return { ok: false, error: NOT_A_PLAYLIST_LINK }
  }
  const match = PATH.exec(url.pathname)
  return match?.[1] ? { ok: true, id: match[1] } : { ok: false, error: NOT_A_PLAYLIST_LINK }
}

/**
 * A generated cover for a playlist: two hues worked out from its ID, so the
 * same playlist always has the same cover and different ones usually differ.
 */
export function coverColors(id: string): { from: string; to: string } {
  // FNV-1a hash of the ID.
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h >>>= 0
  const hue = h % 360
  const shift = 40 + ((h >>> 9) % 80)
  return { from: `hsl(${hue} 70% 45%)`, to: `hsl(${(hue + shift) % 360} 65% 28%)` }
}
