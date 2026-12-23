const isRow = (row: unknown, id: string): boolean =>
  typeof row === 'object' && row !== null && 'id' in row && row.id === id

/** A cached list without one row, whichever way the section's list is kept: rows, a page of them, or pages. */
export function removeCachedRow(cached: unknown, id: string): unknown {
  if (Array.isArray(cached)) return cached.filter((row) => !isRow(row, id))
  if (typeof cached !== 'object' || cached === null) return cached
  if ('pages' in cached && Array.isArray(cached.pages)) {
    return { ...cached, pages: cached.pages.map((page) => removeCachedRow(page, id)) }
  }
  if ('items' in cached) return { ...cached, items: removeCachedRow(cached.items, id) }
  if ('data' in cached) return { ...cached, data: removeCachedRow(cached.data, id) }
  return cached
}
