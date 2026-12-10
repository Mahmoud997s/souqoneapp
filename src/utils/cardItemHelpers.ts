import { Listing, CardRawPayload } from '../types/listing.types'
import { UnifiedCardItem } from '../types/unified-card.types'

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

export interface CardImagesOptions {
  /**
   * PartCard reads `raw.images` before `item.images`; every other card reads `item.images` first.
   * Kept as an option so each card keeps its exact current order.
   */
  rawFirst?: boolean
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
 * the first non-empty list of `item.images` / `raw.images` (order per `rawFirst`),
 * else the single `item.imageUrl || raw.imageUrl || item.image || raw.image`;
 * each entry is a URL string or an object read as `url || path`; empty entries are dropped.
 */
export function getCardImages(
  item: CardItemLike | null | undefined,
  { rawFirst = false }: CardImagesOptions = {},
): string[] {
  if (!item) return []
  const fields = item as Record<string, unknown>
  const raw = resolveRawPayload(item)
  const itemList = nonEmptyList(fields.images)
  const rawList = nonEmptyList(raw.images)
  const list = rawFirst ? rawList ?? itemList : itemList ?? rawList
  const single = fields.imageUrl || raw.imageUrl || fields.image || raw.image
  const entries = list ?? (single ? [single] : [])
  return entries.map(imageUrlOf).filter((url): url is string => url !== undefined)
}
