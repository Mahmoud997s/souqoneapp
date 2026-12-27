/**
 * Shared Western-digit (en-US) number formatting utilities (D-381).
 * Re-exported from `src/utils/listing-detail/formatters.ts` for full backward compatibility.
 * Never use for years (2020 stays 2020), phone numbers, IDs, or live TextInput typing.
 */

/**
 * Normalizes Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to Western Latin digits (0-9).
 * Intended for address / location display text on detail pages so mixed digits render consistently.
 */
export function normalizeArabicIndicDigits(text: string): string {
  if (!text) return text
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
}

/**
 * Formats numeric amounts using Western digits with comma separators (en-US locale).
 */
export function formatNumberWestern(num: number | null | undefined): string {
  if (num === null || num === undefined || Number.isNaN(num)) return '0'
  return num.toLocaleString('en-US')
}

/** The one text a card and the listing's page show when there is no usable price. */
export const PRICE_ON_REQUEST = 'اسأل عن السعر'

/**
 * Reads a price the API may send as a number or a Prisma Decimal string ("4500.5").
 * Anything missing or not a number reads as 0, which callers treat as "no price".
 */
export function parsePriceAmount(value: unknown): number {
  const n = parseFloat(String(value ?? '0'))
  return Number.isNaN(n) ? 0 : n
}

/**
 * The one rule that turns a listing's currency into the symbol shown next to a price.
 * Missing, "OMR" or the rial sign (with or without a final dot) -> "ر.ع"; "USD" or "$" (any case) -> "$"; any other code as sent.
 */
export function currencySymbol(currency: unknown): string {
  const code = typeof currency === 'string' ? currency.trim() : ''
  if (!code) return 'ر.ع'
  const upper = code.toUpperCase()
  if (upper === 'OMR' || code.replace(/\.$/, '') === 'ر.ع') return 'ر.ع'
  if (upper === 'USD' || code === '$') return '$'
  return code
}

/**
 * The one card price format: Western digits with thousands separators, then the
 * currency symbol from `currencySymbol` ("18,000 ر.ع", "1,250 $").
 */
export function formatPriceAmount(value: unknown, currency?: unknown): string {
  return `${formatNumberWestern(parsePriceAmount(value))} ${currencySymbol(currency)}`
}

function parseFiniteBound(val: string | number | null | undefined): number | undefined {
  if (val === null || val === undefined || val === '') return undefined
  const n = typeof val === 'number' ? val : Number(val)
  return Number.isFinite(n) ? n : undefined
}

/**
 * Formats an applied price/rate filter chip label with Western thousands separators:
 * - both min & max -> "1,000 - 5,000 ر.ع"
 * - only min       -> "من 1,000 ر.ع"
 * - only max       -> "حتى 5,000 ر.ع"
 * - neither        -> fallbackLabel
 */
export function formatPriceRangeChipLabel(
  min?: string | number | null,
  max?: string | number | null,
  fallbackLabel = 'السعر',
  unit = 'ر.ع'
): string {
  const minNum = parseFiniteBound(min)
  const maxNum = parseFiniteBound(max)

  if (minNum !== undefined && maxNum !== undefined) {
    return `${formatNumberWestern(minNum)} - ${formatNumberWestern(maxNum)} ${unit}`
  }
  if (minNum !== undefined) {
    return `من ${formatNumberWestern(minNum)} ${unit}`
  }
  if (maxNum !== undefined) {
    return `حتى ${formatNumberWestern(maxNum)} ${unit}`
  }
  return fallbackLabel
}
