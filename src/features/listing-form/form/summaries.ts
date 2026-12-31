import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'
import { formatNumberWestern, parsePriceAmount } from '../../../utils/numberFormat'
import type { FormValues } from './types'

/** The word of a chosen option. */
export const choiceLabel = (options: readonly { value: string; label: string }[], value: string | undefined) =>
  options.find((option) => option.value === value)?.label

export const joined = (...parts: (string | undefined)[]) => parts.filter(Boolean).join('، ')

export const priceText = (value: string | undefined, suffix = '') =>
  value ? `${formatNumberWestern(parsePriceAmount(value))} ر.ع${suffix}` : ''

export const photosSummary = (values: FormValues) => {
  const count = (values as { images?: unknown[] }).images?.length ?? 0
  return count > 0 ? countAr(count, COUNT_WORDS.photo) : 'بدون صور'
}
