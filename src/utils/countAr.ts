import { formatNumberWestern } from './numberFormat'

/** One, two, three to ten, and more than ten of a thing. */
export type CountWords = readonly [one: string, two: string, few: string, many: string]

/** After each hundred the words start again. */
const isFew = (count: number) => count % 100 >= 3 && count % 100 <= 10

/** "سيارة واحدة", "سيارتين", "5 سيارات", "11 سيارة": the count as it is said. */
export function countAr(count: number, [one, two, few, many]: CountWords): string {
  if (count === 1) return one
  if (count === 2) return two
  return `${formatNumberWestern(count)} ${isFew(count) ? few : many}`
}

/** The word alone, for a number that is written apart from it: "2" over "سنوات", "11" over "سنة". */
export function countedWordAr(count: number, [, , few, many]: CountWords): string {
  return count === 2 || isFew(count) ? few : many
}
