import type { ChatRoom } from '../types/listing.types'

export type ChatBannerListing = NonNullable<ChatRoom['listing']>

type Raw = Record<string, unknown>

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

function asNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function pickImages(value: unknown): { url: string }[] {
  if (!Array.isArray(value)) return []
  const urls: string[] = []
  for (const item of value) {
    if (typeof item === 'string' && item) urls.push(item)
    else if (item && typeof item === 'object') {
      const url = asString((item as Raw).url)
      if (url) urls.push(url)
    }
  }
  return urls.map((url) => ({ url }))
}

/** The place the banner shows. A wilaya with no governorate still names the place, as on the card. */
function governorateName(raw: Raw): string | undefined {
  const ref = raw.governorateRef as Raw | undefined
  const wilaya = raw.wilayaRef as Raw | null | undefined
  return (
    asString(raw.governorate) ??
    asString(raw.governorateNameAr) ??
    asString(ref?.nameAr) ??
    asString(wilaya?.nameAr)
  )
}

function listingTypeFor(
  entityType: string,
  raw: Raw
): ChatBannerListing['listingType'] | undefined {
  const type = asString(raw.listingType) ?? asString(raw.busListingType)
  if (!type) return undefined
  if (type === 'SALE' || type === 'RENTAL' || type === 'WANTED') return type
  if (type.endsWith('_RENT')) return 'RENTAL'
  if (type.endsWith('_WANTED')) return 'WANTED'
  if (entityType === 'BUS_LISTING' && type === 'BUS_SALE_WITH_CONTRACT') return 'SALE'
  if (type.endsWith('_SALE')) return 'SALE'
  return undefined
}

/**
 * Maps a raw entity-detail payload (any vertical) to the shape ListingBanner expects.
 * Returns only what the payload really contains: no invented prices or labels.
 */
export function mapEntityToBannerListing(
  entityType: string,
  entityId: string,
  raw: unknown
): ChatBannerListing | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Raw

  const isOperator = entityType === 'OPERATOR_LISTING'
  const isService = entityType === 'CAR_SERVICE'

  const price = isOperator
    ? asNumber(r.dailyRate)
    : isService
      ? (asNumber(r.price) ?? asNumber(r.priceFrom))
      : asNumber(r.price)

  const images = isOperator
    ? pickImages(asString(r.profileImageUrl) ? [r.profileImageUrl] : r.images)
    : pickImages(r.images)

  const year = asNumber(r.year)

  return {
    id: entityId,
    title: asString(r.title) ?? asString(r.serviceName) ?? '',
    price,
    priceTo: isService ? asNumber(r.priceTo) : undefined,
    currency: asString(r.currency),
    images,
    listingType: isOperator ? 'RENTAL' : listingTypeFor(entityType, r),
    condition: asString(r.condition),
    governorate: governorateName(r),
    isPriceNegotiable: typeof r.isPriceNegotiable === 'boolean' ? r.isPriceNegotiable : undefined,
    year,
    status: asString(r.status),
  }
}

/** Fetched details win; the room payload only fills what the fetch did not return. */
export function mergeBannerListing(
  base: ChatRoom['listing'] | undefined,
  fetched: ChatBannerListing | null | undefined
): ChatBannerListing | undefined {
  if (!base && !fetched) return undefined
  if (!fetched) return base
  const merged: ChatBannerListing = { ...(base ?? { id: fetched.id, title: fetched.title }) }
  for (const [key, value] of Object.entries(fetched)) {
    if (value === undefined) continue
    if (Array.isArray(value) && value.length === 0) continue
    if (key === 'title' && !value) continue
    ;(merged as Record<string, unknown>)[key] = value
  }
  return merged
}
