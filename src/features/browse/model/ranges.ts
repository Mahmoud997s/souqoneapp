import { formatNumberWestern } from '../../../utils/numberFormat'
import type { Range } from './filters'

const OMR = 'ر.ع'
const KM = 'كم'

/** The ways to say a number: with commas and a unit, or as a year. */
const SAY = {
  price: { number: formatNumberWestern, unit: ` ${OMR}` },
  mileage: { number: formatNumberWestern, unit: ` ${KM}` },
  year: { number: String, unit: '' },
} as const
export type Measure = keyof typeof SAY

/** "حتى 5,000 ر.ع", "من 2021", "1,000 إلى 3,000 ر.ع". */
export function rangeLabel([min, max]: Range, measure: Measure): string {
  const { number, unit } = SAY[measure]
  if (min === null) return max === null ? '' : `حتى ${number(max)}${unit}`
  if (max === null) return `من ${number(min)}${unit}`
  return `${number(min)} إلى ${number(max)}${unit}`
}

/** The ranges the prices fall into: under the first, between each two, and over the last. */
export function priceRanges(steps: readonly number[]): Range[] {
  return [null, ...steps].map((from, index) => {
    const to = steps[index] ?? null
    // What costs exactly a step stands in the range over it.
    return from === null && to !== null ? [null, to - 1] : [from, to]
  })
}

/** "أقل من 1,000 ر.ع" for the first of the prices, "أكثر من 15,000 ر.ع" for the last. */
export function priceRangeLabel(range: Range): string {
  const [min, max] = range
  if (min === null && max !== null) return `أقل من ${formatNumberWestern(max + 1)} ${OMR}`
  if (max === null && min !== null) return `أكثر من ${formatNumberWestern(min)} ${OMR}`
  return rangeLabel(range, 'price')
}

/** The years a buyer thinks in: the last three, the three before them, the four before those, and older. */
export function yearRanges(thisYear = new Date().getFullYear()): Range[] {
  const recent = thisYear - 2
  return [
    [recent, null],
    [recent - 3, recent - 1],
    [recent - 7, recent - 4],
    [null, recent - 8],
  ]
}

/** "2024 وأحدث", "2021 إلى 2023", "أقدم من 2017". */
export function yearRangeLabel(range: Range): string {
  const [min, max] = range
  if (max === null && min !== null) return `${min} وأحدث`
  if (min === null && max !== null) return `أقدم من ${max + 1}`
  return rangeLabel(range, 'year')
}
