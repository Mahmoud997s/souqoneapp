import contract from './options-contract.json'

export type DealType = (typeof contract.dealType)[number]
export type DealTypeSection = keyof typeof contract.dealTypeBySection

export const DEAL_TYPE_BY_SECTION: Record<DealTypeSection, readonly DealType[]> = contract.dealTypeBySection
export const DEAL_TYPE_LABELS: Record<string, string> = contract.labels.dealType

/** Under the deal type of a rented listing, which cannot change until it is offered again. */
export const DEAL_TYPE_LOCKED_HINT = 'الإعلان مؤجر الآن. أعد إتاحته للإيجار أولاً لتغيير نوعه'

export const BUS_CONTRACT_LABELS = contract.labels.busContract

export function isSectionDealType(section: DealTypeSection, value: unknown): value is DealType {
  if (typeof value !== 'string') return false
  return DEAL_TYPE_BY_SECTION[section].some((v) => v === value)
}

export function getDealTypeOptions(section: DealTypeSection): Array<{ value: DealType; label: string }> {
  return DEAL_TYPE_BY_SECTION[section].map((value) => ({
    value,
    label: DEAL_TYPE_LABELS[value] ?? value,
  }))
}

export function getDealTypeLabel(dealType?: string | null, hasContract?: boolean): string {
  if (!dealType) return ''
  if (dealType === 'SALE' && hasContract) return BUS_CONTRACT_LABELS.SALE_WITH_CONTRACT
  return DEAL_TYPE_LABELS[dealType] ?? dealType
}
