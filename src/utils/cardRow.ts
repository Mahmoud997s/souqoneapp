import type { UnifiedCardItem } from '../types/unified-card.types'
import { fieldsOf, flagField, numberField, textField, type Fields } from './fields'
import { extractListingOwnerId } from './isOwnListing'
import { formatListingPrice, type FormattedListingPrice, type ListingPriceInput } from './listingPrice'
import { parsePriceAmount } from './numberFormat'

/** A price above zero, or nothing. */
export function positiveAmount(value: unknown): number | undefined {
  const amount = parsePriceAmount(value)
  return amount > 0 ? amount : undefined
}

function photoUrl(photo: unknown): string {
  const { url, path } = fieldsOf(photo)
  return textField(photo) ?? textField(url) ?? textField(path) ?? ''
}

/** The pictures of a row: its list, or its one picture when it has no list. */
export function photosOf({ images, imageUrl, image }: Fields): string[] {
  const photos = Array.isArray(images) && images.length > 0 ? images : [imageUrl || image]
  return photos.map(photoUrl).filter(Boolean)
}

/** How many pictures the listing has. The server's own count wins: a list row carries only the first few. */
export function photoCountOf({ imageCount, _count, images }: Fields): number | undefined {
  const loaded = Array.isArray(images) ? images.length : undefined
  return [imageCount, fieldsOf(_count).images, loaded].map(numberField).find((count) => count !== undefined && count > 0)
}

type SellerFields = Pick<UnifiedCardItem, 'sellerId' | 'sellerName' | 'sellerAvatarUrl' | 'isVerified' | 'ownerId' | 'isOwn'>

/** The seller facts every card needs. The server nests the owner under `seller` (cars, parts) or `user` (the rest). */
export function sellerFieldsOf(row: Fields): SellerFields {
  const seller = fieldsOf(row.seller ?? row.user)
  return {
    sellerId: textField(seller.id),
    sellerName: textField(seller.displayName) ?? textField(seller.username),
    sellerAvatarUrl: textField(seller.avatarUrl),
    // Search documents carry the flag on the listing itself.
    isVerified: flagField(seller.isVerified) ?? flagField(row.isVerified) ?? false,
    ownerId: extractListingOwnerId(row) ?? undefined,
    isOwn: flagField(row.isOwn),
  }
}

/** A price as the formatter takes it: a number, a decimal in text, or nothing. */
function priceInput(value: unknown): number | string | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined
}

export function formattedPriceOf(row: Fields, kind: Pick<ListingPriceInput, 'isOperator'> = {}): FormattedListingPrice {
  return formatListingPrice({
    dealType: textField(row.dealType),
    price: priceInput(row.price),
    dailyPrice: priceInput(row.dailyPrice),
    monthlyPrice: priceInput(row.monthlyPrice),
    budgetMin: priceInput(row.budgetMin),
    budgetMax: priceInput(row.budgetMax),
    dailyRate: priceInput(row.dailyRate),
    hourlyRate: priceInput(row.hourlyRate),
    currency: textField(row.currency),
    ...kind,
  })
}

type PriceFields = Pick<UnifiedCardItem, 'price' | 'priceText' | 'priceLabel'>

export function priceFieldsOf({ amount, priceText, priceLabel }: FormattedListingPrice): PriceFields {
  return amount > 0 ? { price: amount, priceLabel } : { priceText }
}

/** Cars, buses and equipment: the price, the rental periods, and whether it can be talked down. */
export function vehiclePriceFieldsOf(row: Fields): Partial<UnifiedCardItem> {
  const formatted = formattedPriceOf(row)
  const dailyPrice = positiveAmount(row.dailyPrice)
  const monthlyPrice = positiveAmount(row.monthlyPrice)
  // A rental with neither period has one price, and nothing says what it covers.
  const hasPeriod = row.dealType !== 'RENTAL' || dailyPrice !== undefined || monthlyPrice !== undefined
  return {
    ...priceFieldsOf(hasPeriod ? formatted : { ...formatted, priceLabel: undefined }),
    // A wanted ad shows its budget, which may be a range.
    ...(row.dealType === 'WANTED' && { priceText: formatted.priceText }),
    dailyPrice,
    monthlyPrice,
    isPriceNegotiable: row.isPriceNegotiable === true,
  }
}
