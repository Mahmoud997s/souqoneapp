const two = (part: number) => String(part).padStart(2, '0')

/** The calendar day of a moment where the phone is, as `YYYY-MM-DD`. */
export function localDay(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** A `YYYY-MM-DD` day as a moment inside it, or nothing when the text holds none. */
export function parseDay(text: string): Date | undefined {
  const [year, month, day] = text.split('-').map(Number)
  if (!year || !month || !day) return undefined
  // Noon, so the day stands whatever the clocks do that night.
  return new Date(year, month - 1, day, 12)
}
