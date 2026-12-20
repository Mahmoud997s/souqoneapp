import { PRICE_ON_REQUEST, currencySymbol, formatNumberWestern, formatPriceAmount, parsePriceAmount } from './numberFormat'

export interface ListingPriceInput {
  dealType?: string | null
  price?: number | string | null
  dailyPrice?: number | string | null
  monthlyPrice?: number | string | null
  budgetMin?: number | string | null
  budgetMax?: number | string | null
  dailyRate?: number | string | null
  hourlyRate?: number | string | null
  currency?: string | null
  isOperator?: boolean
}

export interface FormattedListingPrice {
  amount: number
  priceLabel?: string
  priceText: string
}

function formatBudgetRange(
  budgetMinRaw: number | string | null | undefined,
  budgetMaxRaw: number | string | null | undefined,
  currency?: string | null,
): FormattedListingPrice | null {
  const min = parsePriceAmount(budgetMinRaw)
  const max = parsePriceAmount(budgetMaxRaw)
  const cur = currencySymbol(currency)
  if (min > 0 && max > 0) {
    return {
      amount: max,
      priceText: `${formatNumberWestern(min)} - ${formatNumberWestern(max)} ${cur}`,
    }
  }
  if (max > 0) {
    return { amount: max, priceText: `حتى ${formatPriceAmount(max, currency)}` }
  }
  if (min > 0) {
    return { amount: min, priceText: `من ${formatPriceAmount(min, currency)}` }
  }
  return null
}

/**
 * Single shared price formatter for section card mappers, chat banners/cards, and similar listings.
 */
export function formatListingPrice(input?: ListingPriceInput | null): FormattedListingPrice {
  if (!input) return { amount: 0, priceText: PRICE_ON_REQUEST }

  const currency = input.currency
  if (input.isOperator) {
    const dailyRate = parsePriceAmount(input.dailyRate)
    if (dailyRate > 0) {
      return {
        amount: dailyRate,
        priceLabel: 'يوم',
        priceText: `${formatPriceAmount(dailyRate, currency)} / يوم`,
      }
    }
    const hourlyRate = parsePriceAmount(input.hourlyRate)
    if (hourlyRate > 0) {
      return {
        amount: hourlyRate,
        priceLabel: 'ساعة',
        priceText: `${formatPriceAmount(hourlyRate, currency)} / ساعة`,
      }
    }
    return { amount: 0, priceText: PRICE_ON_REQUEST }
  }

  const upperDeal = typeof input.dealType === 'string' ? input.dealType.trim().toUpperCase() : ''
  const rawPrice = parsePriceAmount(input.price)
  const daily = parsePriceAmount(input.dailyPrice)
  const monthly = parsePriceAmount(input.monthlyPrice)

  if (upperDeal === 'WANTED') {
    const budget = formatBudgetRange(input.budgetMin, input.budgetMax, currency)
    if (budget) return budget
    if (rawPrice > 0) {
      return { amount: rawPrice, priceText: formatPriceAmount(rawPrice, currency) }
    }
    return { amount: 0, priceText: PRICE_ON_REQUEST }
  }

  if (upperDeal === 'RENTAL') {
    if (daily > 0) {
      return { amount: daily, priceLabel: 'يوم', priceText: `${formatPriceAmount(daily, currency)} / يوم` }
    }
    if (monthly > 0) {
      return { amount: monthly, priceLabel: 'شهر', priceText: `${formatPriceAmount(monthly, currency)} / شهر` }
    }
    if (rawPrice > 0) {
      return { amount: rawPrice, priceLabel: 'يوم', priceText: `${formatPriceAmount(rawPrice, currency)} / يوم` }
    }
    return { amount: 0, priceText: PRICE_ON_REQUEST }
  }

  if (upperDeal === 'SALE') {
    if (rawPrice > 0) {
      return { amount: rawPrice, priceText: formatPriceAmount(rawPrice, currency) }
    }
    return { amount: 0, priceText: PRICE_ON_REQUEST }
  }

  // Unspecified dealType (e.g. similar listing cards that carry dailyPrice/monthlyPrice without dealType):
  // Never show "0 / يوم" when dailyPrice/monthlyPrice is 0.
  if (daily > 0) {
    return { amount: daily, priceLabel: 'يوم', priceText: `${formatPriceAmount(daily, currency)} / يوم` }
  }
  if (monthly > 0) {
    return { amount: monthly, priceLabel: 'شهر', priceText: `${formatPriceAmount(monthly, currency)} / شهر` }
  }
  if (rawPrice > 0) {
    return { amount: rawPrice, priceText: formatPriceAmount(rawPrice, currency) }
  }
  return { amount: 0, priceText: PRICE_ON_REQUEST }
}
