import { formatNumberWestern } from './numberFormat'

/** One, two, three to ten, and more than ten of a thing. */
export type CountWords = readonly [one: string, two: string, few: string, many: string]

/** "سيارة واحدة", "سيارتين", "5 سيارات", "11 سيارة": the count as it is said. After each hundred the words start again. */
export function countAr(count: number, [one, two, few, many]: CountWords): string {
  if (count === 1) return one
  if (count === 2) return two
  const rest = count % 100
  return `${formatNumberWestern(count)} ${rest >= 3 && rest <= 10 ? few : many}`
}
