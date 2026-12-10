import { GOVERNORATE_OPTIONS, OMAN_LOCATIONS } from '../constants/locations'
import { formatLocation } from './mappers'
import { type CardItemLike, getCardItemField } from './cardItemHelpers'

export function resolveListingLocation(item: any, rawData?: any): string {
  // A mapped item's `governorate` is already the full label (governorate، wilaya) built by
  // `formatLocation`; mixing it with the raw city below would repeat the city.
  if (item?.raw && typeof item.governorate === 'string' && item.governorate) return item.governorate

  const data = rawData || (item as any)?.raw || item || {}
  const govRef = data.governorateRef || item?.governorateRef
  const wilRef = data.wilayaRef || item?.wilayaRef

  if (govRef || wilRef) {
    const govName = govRef?.nameAr || govRef?.name || govRef?.nameEn || ''
    const wilName = wilRef ? (wilRef.nameAr || wilRef.name || wilRef.nameEn || '') : ''
    if (govName && wilName && govName !== wilName) {
      return `${govName}، ${wilName}`
    }
    return wilName || govName || ''
  }

  const rawGov = data.governorateName || data.details?.governorateName || item?.governorate || data.governorate
  const rawWil = data.wilayaName || data.details?.wilayaName || data.city || item?.city || data.wilaya || item?.wilaya

  let govLabel = ''
  if (typeof rawGov === 'string' && !rawGov.startsWith('OM_') && !rawGov.startsWith('OM-') && isNaN(Number(rawGov))) {
    govLabel = rawGov
  } else if (rawGov) {
    const strGov = String(rawGov).toUpperCase()
    const foundOpt = GOVERNORATE_OPTIONS.find(
      (o) => o.value.toUpperCase() === strGov || o.value.replace('_', '-').toUpperCase() === strGov.replace('_', '-')
    )
    if (foundOpt) {
      govLabel = foundOpt.labelAr
    } else {
      const foundLoc = OMAN_LOCATIONS.find(
        (l) => l.id.toUpperCase() === strGov || l.legacyId?.toUpperCase() === strGov
      )
      if (foundLoc) govLabel = foundLoc.labelAr
    }
  }

  let wilLabel = ''
  if (typeof rawWil === 'string') {
    wilLabel = rawWil
  } else if (rawWil?.nameAr) {
    wilLabel = rawWil.nameAr
  }

  if (govLabel && wilLabel && govLabel !== wilLabel) {
    return `${govLabel}، ${wilLabel}`
  }
  return wilLabel || govLabel || data.location || item?.location || ''
}

export type CardLocationVertical = 'equipment' | 'part' | 'service'

/**
 * The `location` prop a card wrapper passes to ListingCardBase, exactly as each wrapper computed it before.
 * All three use the mapped `governorate` first; when it is empty they differ:
 * - equipment returns `''`, which hides the location row;
 * - part formats the raw payload, then returns `undefined`;
 * - service returns `undefined`.
 * `undefined` lets ListingCardBase run `resolveListingLocation(item)`. CarCard and BusCard pass no location at all.
 * A governorate that is not a string becomes `''`: ListingCardBase hides a non-string location the same way.
 * A raw server row (no `raw`, so no mapper ran) carries a code such as `OM_MUS` in `governorate`; it gets the
 * mapper's own label, `formatLocation(item)`, so it reads the same as the mapped card.
 */
export function getCardLocation(
  vertical: CardLocationVertical,
  item: CardItemLike,
  rawData: unknown = item
): string | undefined {
  const isMapped = getCardItemField(item, 'raw') != null
  const governorate = isMapped ? getCardItemField(item, 'governorate') : formatLocation(item)
  if (governorate) return typeof governorate === 'string' ? governorate : ''
  if (vertical === 'equipment') return ''
  if (vertical === 'part') return formatLocation(rawData) || undefined
  return undefined
}
