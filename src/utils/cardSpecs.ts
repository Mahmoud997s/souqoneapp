/**
 * Small formatters for the spec pills on the vehicle cards (car, bus, equipment).
 * They keep the exact output of the inline expressions they replaced.
 */

/** Label for a code when the map has it, otherwise the value as given (including undefined). */
export function labelOrValue<T>(labels: Record<string, string>, value: T): string | T {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(labels, value)
    ? labels[value]
    : value
}

/** `'N/A'` marks a missing year; the cards compare against it before showing the year pill. */
export function formatCardYear(value: unknown): string {
  return value ? String(value) : 'N/A'
}

/** "12,000 كم", or '' when there is no mileage. */
export function formatCardMileage(value: unknown): string {
  return value ? `${Number(value).toLocaleString('en-US')} كم` : ''
}
