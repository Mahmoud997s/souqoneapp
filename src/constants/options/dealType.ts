import contract from './options-contract.json'

export type DealType = (typeof contract.dealType)[number]
export type DealTypeSection = keyof typeof contract.dealTypeBySection

export const DEAL_TYPES: readonly DealType[] = contract.dealType
export const DEAL_TYPE_BY_SECTION: Record<DealTypeSection, readonly DealType[]> = contract.dealTypeBySection
export const DEAL_TYPE_LABELS: Record<string, string> = contract.labels.dealType

export const BUS_CONTRACT_LABEL = 'مع عقد تشغيل' as const
export const BUS_SALE_WITH_CONTRACT_LABEL = 'بيع مع عقد تشغيل' as const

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
  if (dealType === 'SALE' && hasContract) return BUS_SALE_WITH_CONTRACT_LABEL
  return DEAL_TYPE_LABELS[dealType] ?? dealType
}

export interface BusDealFilterOption {
  id: string
  dealType: DealType
  hasContract: boolean | undefined
  label: string
}

export function getBusDealFilterOptions(): BusDealFilterOption[] {
  return DEAL_TYPE_BY_SECTION.buses.flatMap((dealType) =>
    dealType === 'SALE'
      ? [
          {
            id: 'SALE',
            dealType: 'SALE' satisfies DealType,
            hasContract: undefined,
            label: DEAL_TYPE_LABELS.SALE ?? 'SALE',
          },
          {
            id: 'SALE_WITH_CONTRACT',
            dealType: 'SALE' satisfies DealType,
            hasContract: true,
            label: BUS_SALE_WITH_CONTRACT_LABEL,
          },
        ]
      : [
          {
            id: dealType,
            dealType,
            hasContract: undefined,
            label: DEAL_TYPE_LABELS[dealType] ?? dealType,
          },
        ]
  )
}
