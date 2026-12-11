import { Listing, CardRawPayload } from '../types/listing.types'
import { UnifiedCardItem } from '../types/unified-card.types'
import { PRICE_ON_REQUEST, formatNumberWestern, formatPriceAmount, parsePriceAmount } from './numberFormat'

export type { CardRawPayload }

export type CardItemLike =
  | UnifiedCardItem
  | Listing
  | {
      isPriceNegotiable?: boolean
      isVerified?: boolean
      raw?: CardRawPayload
      user?: { isVerified?: boolean; id?: string }
      seller?: { isVerified?: boolean; id?: string }
      [key: string]: unknown
    }

function resolveRawPayload(item: CardItemLike): CardRawPayload {
  if ('raw' in item && item.raw && typeof item.raw === 'object') {
    return item.raw
  }
  return item as CardRawPayload
}

/**
 * Returns whether price is negotiable for a card item.
 * Preserves the exact runtime precedence:
 * item.isPriceNegotiable ?? raw.isPriceNegotiable
 */
export function getCardPriceNegotiable(item: CardItemLike | null | undefined): boolean | undefined {
  if (!item) return undefined
  const raw = resolveRawPayload(item)
  return item.isPriceNegotiable ?? raw.isPriceNegotiable
}

/**
 * Returns whether the seller is verified for a card item.
 * Preserves the exact runtime precedence:
 * item.isVerified ?? raw.isVerified ?? raw.user?.isVerified ?? raw.seller?.isVerified ?? false
 */
export function getCardSellerVerified(item: CardItemLike | null | undefined): boolean {
  if (!item) return false
  const raw = resolveRawPayload(item)
  return Boolean(
    item.isVerified ??
    raw.isVerified ??
    raw.user?.isVerified ??
    raw.seller?.isVerified ??
    false
  )
}

function nonEmptyList(value: unknown): unknown[] | undefined {
  return Array.isArray(value) && value.length > 0 ? value : undefined
}

function imageUrlOf(entry: unknown): string | undefined {
  if (typeof entry === 'string') return entry || undefined
  if (!entry || typeof entry !== 'object') return undefined
  const { url, path } = entry as { url?: unknown; path?: unknown }
  const resolved = url || path
  return typeof resolved === 'string' && resolved ? resolved : undefined
}

/**
 * Returns the image URLs a card displays.
 * Preserves the exact runtime precedence of the five card wrappers:
 * the first non-empty list of `item.images`, then `raw.images`,
 * else the single `item.imageUrl || raw.imageUrl || item.image || raw.image`;
 * each entry is a URL string or an object read as `url || path`; empty entries are dropped.
 */
export function getCardImages(item: CardItemLike | null | undefined): string[] {
  if (!item) return []
  const fields = item as Record<string, unknown>
  const raw = resolveRawPayload(item)
  const itemList = nonEmptyList(fields.images)
  const rawList = nonEmptyList(raw.images)
  const list = itemList ?? rawList
  const single = fields.imageUrl || raw.imageUrl || fields.image || raw.image
  const entries = list ?? (single ? [single] : [])
  return entries.map(imageUrlOf).filter((url): url is string => url !== undefined)
}

export interface VehiclePriceOptions {
  /** The card treats this listing as a rental (each card has its own rental listing types). */
  isRental: boolean
  /** `EQUIPMENT_WANTED` on CarCard and EquipCard; BusCard never shows a budget. */
  isWanted?: boolean
}

/**
 * Price line shared by CarCard, BusCard and EquipCard.
 * Keeps the exact runtime precedence of the inline block it replaced:
 * `priceText`, then PRICE_ON_REQUEST, then the first price found, with the rental
 * suffix or the wanted budget on top. The currency is read from the item only.
 */
export function getVehiclePriceLabel(
  item: CardItemLike,
  { isRental, isWanted = false }: VehiclePriceOptions,
): string {
  const fields = item as Record<string, unknown>
  if (fields.priceText) return String(fields.priceText)

  const raw = resolveRawPayload(item) as Record<string, unknown>
  if (!fields.price && !raw.price && !raw.dailyPrice && !raw.monthlyPrice) return PRICE_ON_REQUEST

  const withCurrency = (amount: unknown) => formatPriceAmount(amount, fields.currency)
  const base = withCurrency(fields.price || raw.price || raw.dailyPrice || raw.monthlyPrice || raw.budgetMax)

  if (isRental) {
    if (fields.priceLabel) return `${base} / ${String(fields.priceLabel)}`
    if (raw.dailyPrice) return `${withCurrency(raw.dailyPrice)} / يوم`
    if (raw.monthlyPrice) return `${withCurrency(raw.monthlyPrice)} / شهر`
    return base
  }
  if (isWanted && raw.budgetMax) return `الميزانية: ${withCurrency(raw.budgetMax)}`
  return base
}

/**
 * Price line for PartCard. Unlike the vehicle cards, a real price beats `priceText`,
 * and the raw price and currency beat the item's.
 */
export function getPartPriceLabel(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  const raw = resolveRawPayload(item) as Record<string, unknown>
  const amount = parsePriceAmount(raw.price ?? fields.price)
  if (amount > 0) {
    return formatPriceAmount(amount, raw.currency ?? fields.currency)
  }
  return fields.priceText ? String(fields.priceText) : PRICE_ON_REQUEST
}

/**
 * Price line for ServiceCard: "من X" or a "X - Y" range when the raw payload has a higher `priceTo`,
 * and "حتى Y" when there is no positive lowest price but `priceTo` is positive.
 * `priceTo` is read from `item.raw` only (never from the item itself), as the card always did.
 */
export function getServicePriceLabel(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  const price = fields.price as number | undefined
  const raw = (fields.raw || {}) as Record<string, unknown>
  if (price && price > 0) {
    const priceTo = raw.priceTo as number | undefined
    return priceTo && priceTo > price
      ? `${formatNumberWestern(price)} - ${formatPriceAmount(priceTo, fields.currency)}`
      : `من ${formatPriceAmount(price, fields.currency)}`
  }
  const upTo = parsePriceAmount(raw.priceTo)
  if (upTo > 0) return `حتى ${formatPriceAmount(upTo, fields.currency)}`
  return fields.priceText ? String(fields.priceText) : PRICE_ON_REQUEST
}

/** Listing type as the cards compare it: `listingType`, else the legacy `type` field, else ''. Not upper-cased. */
export function getCardListingType(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  return String(fields.listingType || fields.type || '')
}

/** A top-level field of a card item that its declared types do not list (raw rows carry more than the types say). */
export function getCardItemField(item: CardItemLike, key: string): unknown {
  return (item as Record<string, unknown>)[key]
}

/** `item.details?.[key]` on a raw row, read without an `any` cast. */
export function getCardItemDetailsField(item: CardItemLike, key: string): unknown {
  const details = getCardItemField(item, 'details')
  return details == null ? undefined : (details as Record<string, unknown>)[key]
}
