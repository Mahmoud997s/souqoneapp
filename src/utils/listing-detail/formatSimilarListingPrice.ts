import { formatListingPrice } from '../listingPrice'

export interface FormatSimilarPriceInput {
  dealType?: string | null
  price?: number | string | null
  dailyPrice?: number | string | null
  monthlyPrice?: number | string | null
  budgetMin?: number | string | null
  budgetMax?: number | string | null
  currency?: string | null
}

/**
 * Format a similar-listing card price using the shared listing price formatter.
 * Returns empty string when no positive amount exists.
 */
export function formatSimilarListingPrice(input?: FormatSimilarPriceInput | null): string {
  if (!input) return ''
  const formatted = formatListingPrice({
    dealType: input.dealType,
    price: input.price,
    dailyPrice: input.dailyPrice,
    monthlyPrice: input.monthlyPrice,
    budgetMin: input.budgetMin,
    budgetMax: input.budgetMax,
    currency: input.currency,
  })
  return formatted.amount > 0 ? formatted.priceText : ''
}
