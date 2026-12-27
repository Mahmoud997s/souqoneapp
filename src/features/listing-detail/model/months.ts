import { countAr } from '../../../utils/countAr'

/** A number of months as Arabic counts them. */
export function monthsText(months: number): string {
  return countAr(months, ['شهر', 'شهرين', 'أشهر', 'شهراً'])
}
