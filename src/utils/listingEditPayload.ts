import type { FormPhoto } from './imageUpload'

/**
 * What the ad had and the form no longer does: left out, the server would keep the old value.
 * `clearable` are the fields the server empties on null; a list is emptied with `[]`.
 */
export function emptiedFields(
  values: Readonly<Record<string, unknown>>,
  before: Readonly<Record<string, unknown>>,
  clearable: readonly string[],
): Record<string, null | []> {
  const emptied: Record<string, null | []> = Object.fromEntries(
    clearable.filter((key) => before[key] !== undefined && values[key] === undefined).map((key) => [key, null]),
  )
  return before.features && !values.features ? { ...emptied, features: [] } : emptied
}

/** The photos to send with an edit: nothing when they stand as they did, cover and order too. */
export function changedPhotos(urls: string[], opened: readonly FormPhoto[]): { images?: string[] } {
  const before = opened.map((photo) => photo.uri)
  const changed = urls.length !== before.length || urls.some((url, i) => url !== before[i])
  return changed ? { images: urls } : {}
}
