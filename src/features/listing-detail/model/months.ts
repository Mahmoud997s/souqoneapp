/** A number of months as Arabic counts them. */
export function monthsText(months: number): string {
  if (months === 1) return 'شهر'
  if (months === 2) return 'شهرين'
  return `${months} ${months >= 3 && months <= 10 ? 'أشهر' : 'شهراً'}`
}
