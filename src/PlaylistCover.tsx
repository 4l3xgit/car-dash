import { coverColors } from './playlists'

/** A generated colour cover, the same every time for the same playlist. */
export function PlaylistCover({ id, label }: { id: string; label?: string }) {
  const { from, to } = coverColors(id)
  return (
    <span
      className="cover"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
    />
  )
}
