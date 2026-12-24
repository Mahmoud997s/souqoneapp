import type { GalleryImage, PriceView, RateView, SellerView, SpecItemView } from '../../../../types/listingDetail.types'
import { PRICE_ON_REQUEST, formatPriceAmount } from '../../../../utils/numberFormat'
import { formatMemberSince, parseDecimal } from '../../../../utils/listing-detail/formatters'

/** What every section's mapper does the same way. */

export function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

export function numberOf(value: unknown): number | undefined {
  return typeof value === 'number' && !isNaN(value) ? value : undefined
}

/** The non-empty strings of a list the server may send as anything. */
export function stringsOf(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => textOf(item) ?? [])
}

/** The label of a code in a list of constants, matched without case. An unknown code is kept as it came. */
export function labelOf(list: readonly { id?: string; key?: string; label: string }[], value: unknown): string | undefined {
  const code = textOf(value)
  if (!code) return undefined
  const upper = code.toUpperCase()
  return list.find((item) => (item.id ?? item.key)?.toUpperCase() === upper)?.label ?? code
}

export interface RawImage {
  id?: string | number
  url: string
  order?: number | null
  sortOrder?: number | null
  isPrimary?: boolean | null
}

const orderOf = (image: RawImage) => image.order ?? image.sortOrder ?? 0

/** The primary photo first, then the rest in their order. */
export function imagesOf(images: readonly RawImage[] | null | undefined): GalleryImage[] {
  return [...(images ?? [])]
    .sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) || orderOf(a) - orderOf(b))
    .map((image) => ({ id: String(image.id), url: image.url, order: orderOf(image), isPrimary: Boolean(image.isPrimary) }))
}

export interface RawSeller {
  id?: unknown
  name?: unknown
  displayName?: unknown
  username?: unknown
  avatarUrl?: unknown
  isVerified?: unknown
  createdAt?: unknown
}

/** Who posted the ad. `fallbackName` stands for someone who gave no name. */
export function sellerOf(seller: RawSeller | null | undefined, fallbackName = 'مستخدم سوق ون'): SellerView {
  const createdAt = textOf(seller?.createdAt)
  return {
    id: seller?.id ? String(seller.id) : '',
    name: textOf(seller?.displayName) ?? textOf(seller?.name) ?? textOf(seller?.username) ?? fallbackName,
    avatarUrl: textOf(seller?.avatarUrl),
    isVerified: Boolean(seller?.isVerified),
    memberSinceLabel: createdAt ? formatMemberSince(createdAt) : 'عضو في سوق ون',
  }
}

export interface RawRates {
  dailyPrice?: unknown
  monthlyPrice?: unknown
}

function rateOf(value: unknown, currency: string, per: string): RateView | undefined {
  const amount = parseDecimal(value)
  if (amount === undefined) return undefined
  const formatted = formatPriceAmount(amount, currency)
  return { amount, formatted, label: `${formatted} / ${per}` }
}

export function ratesOf(raw: RawRates, currency: string): Pick<PriceView, 'dailyRate' | 'monthlyRate'> {
  return { dailyRate: rateOf(raw.dailyPrice, currency, 'يوم'), monthlyRate: rateOf(raw.monthlyPrice, currency, 'شهر') }
}

export interface PriceSource extends RawRates {
  currency: string
  isNegotiable: boolean
  isRental: boolean
  /** What is asked when no rate of a rental stands for the price. */
  price: unknown
}

/** A rental is priced by its day, or by its month when it has no day rate. */
export function priceOf({ currency, isNegotiable, isRental, price, ...raw }: PriceSource): PriceView {
  const rates = ratesOf(raw, currency)
  const rate = isRental ? (rates.dailyRate ?? rates.monthlyRate) : undefined
  const amount = rate?.amount ?? parseDecimal(price) ?? 0
  const written = rate?.label ?? formatPriceAmount(amount, currency)
  return { amount, currency, fullPriceLabel: amount > 0 ? written : PRICE_ON_REQUEST, isNegotiable, ...rates }
}

/** A row of the specs: its key, its label and what it says. */
export type SpecRow = readonly [key: string, label: string, value: string | null | undefined]

export function specItemsOf(rows: readonly SpecRow[]): SpecItemView[] {
  return rows.flatMap(([key, label, value]) => (value ? [{ key, label, value }] : []))
}
