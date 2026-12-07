import { type FormEvent, useState } from 'react'
import { MAX_PLAYLISTS, parsePlaylistLink } from '../playlists'
import { PlaylistCover } from '../PlaylistCover'
import type { SavedPlaylist } from '../storage/document'
import { useSavedDocument } from '../storage/useSavedDocument'

export function PlaylistsSection() {
  const { document, update } = useSavedDocument()
  const { playlists } = document
  const [link, setLink] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const full = playlists.length >= MAX_PLAYLISTS

  const add = (e: FormEvent) => {
    e.preventDefault()
    const parsed = parsePlaylistLink(link)
    if (!parsed.ok) return setError(parsed.error)
    if (!name.trim()) return setError('Give the playlist a name.')
    if (playlists.some((p) => p.id === parsed.id)) return setError('That playlist is already saved.')
    const added: SavedPlaylist = { name: name.trim(), id: parsed.id }
    update((current) =>
      current.playlists.length >= MAX_PLAYLISTS ? {} : { playlists: [...current.playlists, added] },
    )
    setLink('')
    setName('')
    setError(null)
  }

  const rename = (id: string, newName: string) =>
    update((current) => ({ playlists: current.playlists.map((p) => (p.id === id ? { ...p, name: newName } : p)) }))

  const move = (id: string, by: -1 | 1) =>
    update((current) => {
      const list = [...current.playlists]
      const from = list.findIndex((p) => p.id === id)
      const to = from + by
      if (from < 0 || to < 0 || to >= list.length) return {}
      const [moved] = list.splice(from, 1)
      if (!moved) return {}
      list.splice(to, 0, moved)
      return { playlists: list }
    })

  const remove = (id: string) =>
    update((current) => ({
      playlists: current.playlists.filter((p) => p.id !== id),
      selectedPlaylistId: current.selectedPlaylistId === id ? null : current.selectedPlaylistId,
    }))

  return (
    <div className="playlists-editor">
      {full ? (
        <p className="lbl">Maximum of {MAX_PLAYLISTS} playlists. Delete one to add another.</p>
      ) : (
        <form className="playlist-form" onSubmit={add}>
          <label className="field">
            <span className="lbl">Spotify link</span>
            <input
              type="text"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://open.spotify.com/playlist/…"
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="lbl">Name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button type="submit" className="add-playlist">
            Add playlist
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {playlists.length > 0 && (
        <ul className="playlist-rows" aria-label="Saved playlists">
          {playlists.map((p, i) => (
            <li key={p.id} className="playlist-row">
              <PlaylistCover id={p.id} />
              <input
                type="text"
                aria-label={`Name of playlist ${i + 1}`}
                value={p.name}
                onChange={(e) => rename(p.id, e.target.value)}
              />
              <button
                type="button"
                aria-label={`Move ${p.name} up`}
                disabled={i === 0}
                onClick={() => move(p.id, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Move ${p.name} down`}
                disabled={i === playlists.length - 1}
                onClick={() => move(p.id, 1)}
              >
                ↓
              </button>
              <button type="button" aria-label={`Delete ${p.name}`} onClick={() => remove(p.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
