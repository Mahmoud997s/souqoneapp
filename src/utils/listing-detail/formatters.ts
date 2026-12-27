import { logWarn } from '../safeLog'
import type { PriceRange } from '../../types/listingDetail.types'
import { currencySymbol, formatNumberWestern } from '../numberFormat'

export { formatNumberWestern }

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

/** A price between two amounts: written out, and as its two ends. */
export function rangePrice(from: number, to: number, currency: unknown): { text: string; range: PriceRange } {
  const range = { from: formatNumberWestern(from), to: formatNumberWestern(to), unit: currencySymbol(currency) }
  return { text: `من ${range.from} إلى ${range.to} ${range.unit}`, range }
}

/** The month and year of a day, as «مايو 2028». Null when there is no day to read. */
export function formatMonthYear(isoDate: string | undefined): string | null {
  if (!isoDate) return null
  const date = new Date(isoDate.trim())
  return isNaN(date.getTime()) ? null : `${ARABIC_MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/**
 * Formats mileage with Western digits and the Arabic kilometer unit.
 * Example: 50000 -> "50,000 كم"
 */
export function formatMileage(mileage: number | null | undefined): string {
  if (mileage === null || mileage === undefined || isNaN(mileage)) return ''
  return `${formatNumberWestern(mileage)} كم`
}

/**
 * Formats seller account creation date into "عضو منذ [Month] [Year]".
 * Uses UTC month and year for consistent timezone-independent formatting.
 */
export function formatMemberSince(isoDate: string): string {
  const monthYear = formatMonthYear(isoDate)
  return monthYear ? `عضو منذ ${monthYear}` : 'عضو في سوق ون'
}

/**
 * Parses a Decimal field that the API may serialize as a JSON string ("1800") or a number.
 * Returns undefined for null/undefined/empty; warns (dev only) and returns undefined for
 * non-numeric input instead of silently coercing it to 0.
 */
export function parseDecimal(value: unknown): number | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return undefined
    const parsed = Number(trimmed)
    if (Number.isFinite(parsed)) return parsed
  }
  logWarn('parseDecimal:Unparseable', value)
  return undefined
}
