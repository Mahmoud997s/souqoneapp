/**
 * Small formatters for the spec pills on the vehicle cards (car, bus, equipment).
 * The year keeps the exact output of the inline expression it replaced; the mileage is short.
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

/**
 * Short mileage for the card pill: "800 كم", "1.5 ألف كم", "15 ألف كم", "1,250 ألف كم";
 * '' when there is no usable mileage. The listing page keeps the full number.
 */
export function formatCardMileage(value: unknown): string {
  if (!value) return ''
  const km = Number(value)
  if (!Number.isFinite(km) || km <= 0) return ''
  if (km < 1000) return `${Math.round(km).toLocaleString('en-US')} كم`
  const thousands = km / 1000
  // One decimal under 10 thousand (1.5), whole thousands above.
  const shown = thousands < 9.95 ? Math.round(thousands * 10) / 10 : Math.round(thousands)
  return `${shown.toLocaleString('en-US')} ألف كم`
}
