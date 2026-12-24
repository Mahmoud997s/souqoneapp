import type { BusContractView } from '../../../../types/busDetailViewModel.types'
import type { PriceView } from '../../../../types/listingDetail.types'
import { computeBusContractEstimate } from '../../../../utils/listing-detail/computeBusContractEstimate'
import { formatMonthYear } from '../../../../utils/listing-detail/formatters'
import { formatPriceAmount } from '../../../../utils/numberFormat'
import type { ContractCard } from '../detailPage.types'

/** The working contract of a bus on sale, as its card says it. Null when there is none to speak of. */
export function busContract(contract: BusContractView, price: PriceView, now: Date): ContractCard | null {
  if (contract.access === 'hidden') return null
  if (contract.access === 'locked') return { isLocked: true }
  const { clientName, monthlyIncome, durationMonths, expiryIso } = contract
  const estimate = computeBusContractEstimate(
    { dealType: 'SALE', price: price.amount, monthlyIncome, durationMonths, expiryIso },
    now,
  )
  const { remainingIncome } = estimate
  return {
    isLocked: false,
    client: clientName ?? null,
    monthlyIncome: formatPriceAmount(monthlyIncome, price.currency),
    remainingIncome: remainingIncome === null ? null : formatPriceAmount(remainingIncome, price.currency),
    recoveryPercent: estimate.recoveryPercent,
    annualYieldPercent: estimate.annualYieldPercent,
    paybackMonths: estimate.paybackMonths,
    monthsLeft: estimate.remainingMonths,
    durationMonths: durationMonths ?? null,
    endsOn: formatMonthYear(expiryIso),
  }
}
