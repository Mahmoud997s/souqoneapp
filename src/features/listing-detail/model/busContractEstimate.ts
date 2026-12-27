/** What a contract sold with a bus is worked out from. */
export interface BusContractEstimateInput {
  /** The bus's sale price. 0 when it is on request. */
  price: number
  /** Above 0: a contract without an income is not shown at all. */
  monthlyIncome: number
  /** The contract's whole length, read when it has no end date. */
  durationMonths?: number
  expiryIso?: string
}

export interface BusContractEstimate {
  /** Whole months, rounded up. Null when neither an end date nor a length is known. */
  remainingMonths: number | null
  remainingIncome: number | null
  /** What the remaining income pays back of the price, with no ceiling at 100. */
  recoveryPercent: number | null
  /** A year's income against the price, to one decimal place. */
  annualYieldPercent: number | null
  paybackMonths: number | null
}

const DAY_MS = 24 * 60 * 60 * 1000
const AVERAGE_DAYS_PER_MONTH = 30.4375

/** Months to the end date: 0 once it is reached, at least 1 before. Null without a readable date. */
function monthsUntil(expiryIso: string | undefined, now: Date): number | null {
  const ends = expiryIso ? new Date(expiryIso).getTime() : NaN
  if (isNaN(ends)) return null
  const days = (ends - now.getTime()) / DAY_MS
  return days <= 0 ? 0 : Math.max(1, Math.ceil(days / AVERAGE_DAYS_PER_MONTH))
}

function remainingMonthsOf({ expiryIso, durationMonths }: BusContractEstimateInput, now: Date): number | null {
  const untilEnd = monthsUntil(expiryIso, now)
  if (untilEnd !== null) return untilEnd
  return durationMonths === undefined ? null : Math.max(0, Math.round(durationMonths))
}

/** The figures that need a price to stand against. */
function againstPrice({ price, monthlyIncome }: BusContractEstimateInput, remainingIncome: number | null) {
  if (!(price > 0)) return { recoveryPercent: null, annualYieldPercent: null, paybackMonths: null }
  return {
    recoveryPercent: remainingIncome === null ? null : Math.round((remainingIncome / price) * 100),
    annualYieldPercent: Number((((monthlyIncome * 12) / price) * 100).toFixed(1)),
    paybackMonths: Math.ceil(price / monthlyIncome),
  }
}

export function computeBusContractEstimate(input: BusContractEstimateInput, now: Date): BusContractEstimate {
  const remainingMonths = remainingMonthsOf(input, now)
  const remainingIncome = remainingMonths === null ? null : input.monthlyIncome * remainingMonths
  return { remainingMonths, remainingIncome, ...againstPrice(input, remainingIncome) }
}
