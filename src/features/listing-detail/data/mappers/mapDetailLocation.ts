import type { LocationView } from '../../../../types/listingDetail.types'

interface DetailLocationRef {
  nameAr?: string | null
}

export interface DetailLocationInput {
  governorateRef?: DetailLocationRef | null
  wilayaRef?: DetailLocationRef | null
  governorate?: unknown
  city?: unknown
  latitude?: unknown
  longitude?: unknown
}

const DEFAULT_LOCATION_TEXT = 'سلطنة عُمان'

const asText = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined

const asCoordinate = (value: unknown): number | undefined =>
  typeof value === 'number' && !isNaN(value) ? value : undefined

/**
 * The one location mapper for every listing detail page.
 * Prefers the governorate/wilaya refs, falls back to the plain strings,
 * and treats missing, NaN or 0,0 coordinates as "no map".
 */
export function mapDetailLocation(raw: DetailLocationInput): LocationView {
  const governorateName = asText(raw.governorateRef?.nameAr) || asText(raw.governorate)
  const wilayaName = asText(raw.wilayaRef?.nameAr) || asText(raw.city)

  // A wilaya that carries its governorate's name is said once.
  const names = [governorateName, wilayaName === governorateName ? undefined : wilayaName]
  const fullLocationText = names.filter(Boolean).join('، ') || DEFAULT_LOCATION_TEXT

  const lat = asCoordinate(raw.latitude)
  const lng = asCoordinate(raw.longitude)
  const hasCoordinates = lat !== undefined && lng !== undefined && (lat !== 0 || lng !== 0)

  return {
    governorateName,
    wilayaName,
    fullLocationText,
    latitude: hasCoordinates ? lat : undefined,
    longitude: hasCoordinates ? lng : undefined,
  }
}
