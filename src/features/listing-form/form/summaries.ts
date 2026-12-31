import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import { formatNumberWestern, parsePriceAmount } from '../../../utils/numberFormat'
import { isRental } from './deal'
import type { FormValues } from './types'

/** The word of a chosen option. */
export const choiceLabel = (options: readonly { value: string; label: string }[], value: string | undefined) =>
  options.find((option) => option.value === value)?.label

export const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('، ')

export const priceText = (value: string | undefined, suffix = '') =>
  value ? `${formatNumberWestern(parsePriceAmount(value))} ر.ع${suffix}` : ''

/** The words that name a vehicle, as one line. */
export const vehicleName = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ')

/** A sale's price, or a rental's by the day and else by the month. */
export function saleOrRentText(values: FormValues) {
  const { price, dailyPrice, monthlyPrice } = values as { price?: string; dailyPrice?: string; monthlyPrice?: string }
  if (!isRental(values)) return priceText(price)
  return priceText(dailyPrice, ' باليوم') || priceText(monthlyPrice, ' بالشهر')
}

export const photosSummary = (values: FormValues) => {
  const count = (values as { images?: unknown[] }).images?.length ?? 0
  return count > 0 ? countAr(count, COUNT_WORDS.photo) : 'بدون صور'
}
