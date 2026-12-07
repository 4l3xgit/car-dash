/** A copy of `list` with the item at `from` moved to `to` (unchanged if out of range). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

/** A copy of `list` with `item` added at the end, or `list` itself if it already holds `max` items. */
export function appendUnlessFull<T>(list: T[], item: T, max: number): T[] {
  return list.length >= max ? list : [...list, item]
}
