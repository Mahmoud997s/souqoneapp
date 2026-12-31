import type { ListingPlace } from '../../store/listingDraftStore'

/** How a published ad's values are written into a form. */

export const typed = (value: number | string | null | undefined) =>
  value === null || value === undefined ? '' : String(value)

/** An amount of zero is the server's "none". */
export const amount = (value: number | string | null | undefined) => (Number(value) ? String(value) : '')

export const coordinate = (value: number | string | null | undefined) => (value != null ? Number(value) : null)

interface ServerPlaceRef {
  id?: number
  nameAr?: string | null
}

interface ServerPlace {
  governorateId?: number | null
  wilayaId?: number | null
  governorateRef?: ServerPlaceRef | null
  wilayaRef?: ServerPlaceRef | null
  latitude?: number | string | null
  longitude?: number | string | null
  whatsappEnabled?: boolean | null
}

/** Where a published ad is; `named` holds the names an older row carries without a place record. */
export const placeFromServer = (
  raw: ServerPlace,
  named: { governorate?: string | null; wilaya?: string | null },
): ListingPlace => ({
  governorateId: Number(raw.governorateId ?? raw.governorateRef?.id) || null,
  wilayaId: Number(raw.wilayaId ?? raw.wilayaRef?.id) || null,
  governorateName: raw.governorateRef?.nameAr || named.governorate || '',
  wilayaName: raw.wilayaRef?.nameAr || named.wilaya || '',
  latitude: coordinate(raw.latitude),
  longitude: coordinate(raw.longitude),
  whatsappEnabled: raw.whatsappEnabled === true,
})

/** Original or aftermarket as the form's two choices; an ad that never said chooses neither. */
export const originalChoice = (value: boolean | null | undefined) =>
  typeof value === 'boolean' ? (`${value}` as const) : ''
