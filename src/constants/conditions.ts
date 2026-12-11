import { labelOrValue } from '../utils/cardSpecs'

/**
 * The short condition words that search and chat share: the search filter options,
 * the active search chip and the chat listing banner.
 */
export const LISTING_CONDITION_OPTIONS = [
  { value: 'NEW', label: 'جديد' },
  { value: 'LIKE_NEW', label: 'شبه جديد' },
  { value: 'USED', label: 'مستعمل' },
] as const

const LISTING_CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  LISTING_CONDITION_OPTIONS.map((option) => [option.value, option.label]),
)

/** Condition code -> its short word, or undefined when the code has none. */
export function getListingConditionLabel(code: string): string | undefined {
  const label = labelOrValue(LISTING_CONDITION_LABELS, code)
  return label === code ? undefined : label
}
