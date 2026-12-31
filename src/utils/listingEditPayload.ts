import type { ListingForm } from '../store/listingDraftStore'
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

/** The id a repeat of a send is known by. */
export const repeatKey = (form: ListingForm) => (form.operationId ? { operationId: form.operationId } : {})

/** A new ad: what the form holds, its photos in order, and the id a repeat is known by. */
export function newAdPayload<Values extends object>(values: Values, form: ListingForm, photoUrls: string[]) {
  return {
    ...values,
    ...repeatKey(form),
    images: photoUrls,
  }
}

interface AdEdit<Form, Values> {
  form: Form
  /** The ad as the edit found it, to tell what was emptied. */
  opened: Form
  photoUrls: string[]
  toValues: (form: Form) => Values
  clearable: readonly string[]
}

type LockableForm = ListingForm & { isDealTypeLocked?: boolean }

/** A change to a published ad: an emptied field is sent as such, the photos only when changed. */
export function editedAdPayload<Form extends LockableForm, Values extends object>({
  form,
  opened,
  photoUrls,
  toValues,
  clearable,
}: AdEdit<Form, Values>) {
  const values = toValues(form)
  // The server keeps a rented ad's deal type, and refuses a request that names another.
  // A section without deal types, such as services, has none to send.
  const { dealType, ...rest } = values as Values & { dealType?: string }
  return {
    ...(rest as Omit<Values, 'dealType'>),
    ...(form.isDealTypeLocked || dealType === undefined ? {} : { dealType }),
    ...emptiedFields(values as Record<string, unknown>, toValues(opened) as Record<string, unknown>, clearable),
    version: form.version || 1,
    ...changedPhotos(photoUrls, opened.images),
  }
}
