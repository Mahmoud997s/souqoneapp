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

/** Names a card in a list that mixes sections, where two can share an id. */
export function cardKey(item: UnifiedCardItem): string {
  return `${item.contactEntityType}:${item.id}`
}

/**
 * Whether the price is negotiable, as the mapper set it on the card item.
 * The server row is not read: a missing flag stays unknown.
 */
export function getCardPriceNegotiable(item: CardItemLike | null | undefined): boolean | undefined {
  if (!item) return undefined
  return item.isPriceNegotiable
}

/**
 * Whether the seller is verified, as the mapper set it on the card item
 * (owner object first, then the listing flag). The server row is not read.
 */
export function getCardSellerVerified(item: CardItemLike | null | undefined): boolean {
  if (!item) return false
  return Boolean(item.isVerified)
}

function imageUrlOf(entry: unknown): string | undefined {
  if (typeof entry === 'string') return entry || undefined
  if (!entry || typeof entry !== 'object') return undefined
  const { url, path } = entry as { url?: unknown; path?: unknown }
  const resolved = url || path
  return typeof resolved === 'string' && resolved ? resolved : undefined
}

/**
 * The image URLs a card displays: the mapped `images` list (the mapper already falls back
 * to the row's single `imageUrl` or `image`). Each entry is a URL string or an object read
 * as `url || path`; empty entries are dropped. The server row is not read.
 */
export function getCardImages(item: CardItemLike | null | undefined): string[] {
  if (!item) return []
  const { images } = item as { images?: unknown }
  if (!Array.isArray(images)) return []
  return images.map(imageUrlOf).filter((url): url is string => url !== undefined)
}

export interface VehiclePriceOptions {
  /** The card treats this listing as a rental (each card has its own rental listing types). */
  isRental: boolean
}

/**
 * Price line shared by CarCard, BusCard and EquipCard. Reads only the mapped card fields.
 * `priceText` wins (the mapper sets it for "on request" and for a wanted budget), then the
 * price with the rental period: the mapper's `priceLabel`, else the daily price, else the
 * monthly price. The currency is read from the item only.
 */
export function getVehiclePriceLabel(item: CardItemLike, { isRental }: VehiclePriceOptions): string {
  const fields = item as Record<string, unknown>
  if (fields.priceText) return String(fields.priceText)

  const amount = fields.price || fields.dailyPrice || fields.monthlyPrice
  if (!amount) return PRICE_ON_REQUEST

  const withCurrency = (value: unknown) => formatPriceAmount(value, fields.currency)
  const base = withCurrency(amount)

  if (isRental) {
    if (fields.priceLabel) return `${base} / ${String(fields.priceLabel)}`
    if (fields.dailyPrice) return `${withCurrency(fields.dailyPrice)} / يوم`
    if (fields.monthlyPrice) return `${withCurrency(fields.monthlyPrice)} / شهر`
  }
  return base
}

/**
 * Price line for PartCard. Unlike the vehicle cards, a real price beats `priceText`.
 * Reads only the mapped price and currency.
 */
export function getPartPriceLabel(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  const amount = parsePriceAmount(fields.price)
  if (amount > 0) {
    return formatPriceAmount(amount, fields.currency)
  }
  return fields.priceText ? String(fields.priceText) : PRICE_ON_REQUEST
}

/**
 * Price line for ServiceCard: "من X" or a "X - Y" range when the mapped `priceTo` is higher,
 * and "حتى Y" when there is no positive lowest price but `priceTo` is positive.
 * Reads only the mapped card fields; mapServiceToCard copies `priceTo` from the server row.
 */
export function getServicePriceLabel(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  const price = parsePriceAmount(fields.price)
  const priceTo = parsePriceAmount(fields.priceTo)
  if (price > 0) {
    return priceTo > price
      ? `${formatNumberWestern(price)} - ${formatPriceAmount(priceTo, fields.currency)}`
      : `من ${formatPriceAmount(price, fields.currency)}`
  }
  if (priceTo > 0) return `حتى ${formatPriceAmount(priceTo, fields.currency)}`
  return fields.priceText ? String(fields.priceText) : PRICE_ON_REQUEST
}

/** Deal type as the cards compare it: `dealType`, else ''. */
export function getCardDealType(item: CardItemLike): string {
  const fields = item as Record<string, unknown>
  return typeof fields.dealType === 'string' ? fields.dealType : ''
}

/** A top-level field of a card item that its declared types do not list (raw rows carry more than the types say). */
export function getCardItemField(item: CardItemLike, key: string): unknown {
  return (item as Record<string, unknown>)[key]
}
