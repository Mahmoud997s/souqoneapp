import type { Range } from '../../model/filters'

/** The two ends of a range, each left out of the question when it has no number. */
export const limitsOf = (range: Range | undefined) => ({ min: range?.[0] ?? undefined, max: range?.[1] ?? undefined })
