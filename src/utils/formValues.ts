import type { ListingPlace } from '../store/listingDraftStore'

/** The ad's title and description as the server receives them. */
export const writtenValues = (form: { title?: string; description?: string }) => ({
  title: form.title?.trim() ?? '',
  description: form.description?.trim() ?? '',
})

/** Where the ad is and how it is reached, as the server receives it. */
export const placeValues = (form: Partial<ListingPlace>) => ({
  governorateId: form.governorateId ?? undefined,
  wilayaId: form.wilayaId ?? undefined,
  latitude: form.latitude ?? undefined,
  longitude: form.longitude ?? undefined,
  whatsappEnabled: form.whatsappEnabled === true,
})

/** The chosen place by name, as a published row carries it, for the preview card. */
export const placeRefs = (form: ListingPlace) => ({
  governorateRef: { nameAr: form.governorateName },
  wilayaRef: { nameAr: form.wilayaName },
})

/** What a typed field sends: nothing when it is left empty. */
export const optionalText = (value: string | undefined) => value?.trim() || undefined
export const optionalNumber = (value: string | undefined) =>
  value && !isNaN(Number(value)) ? Number(value) : undefined
/** The list with `value` added, or taken out where it is already there. */
export const toggled = (list: readonly string[], value: string) =>
  list.includes(value) ? list.filter((other) => other !== value) : [...list, value]
