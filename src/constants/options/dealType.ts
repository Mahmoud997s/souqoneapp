import contract from './options-contract.json'

export type DealType = (typeof contract.dealType)[number]
export type DealTypeSection = keyof typeof contract.dealTypeBySection

export const DEAL_TYPES = contract.dealType
export const DEAL_TYPE_BY_SECTION = contract.dealTypeBySection
export const DEAL_TYPE_LABELS: Record<string, string> = contract.labels.dealType

export const BUS_CONTRACT_LABEL = 'مع عقد تشغيل' as const
export const BUS_SALE_WITH_CONTRACT_LABEL = 'بيع مع عقد تشغيل' as const

export function isSectionDealType(section: DealTypeSection, value: unknown): value is DealType {
  if (typeof value !== 'string') return false
  return (DEAL_TYPE_BY_SECTION[section] as readonly string[]).includes(value)
}

export function getDealTypeOptions(section: DealTypeSection): Array<{ value: DealType; label: string }> {
  return (DEAL_TYPE_BY_SECTION[section] as readonly DealType[]).map((value) => ({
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
  return (DEAL_TYPE_BY_SECTION.buses as readonly DealType[]).flatMap((dealType) =>
    dealType === 'SALE'
      ? [
          {
            id: 'SALE',
            dealType: 'SALE' as DealType,
            hasContract: undefined,
            label: DEAL_TYPE_LABELS.SALE ?? 'SALE',
          },
          {
            id: 'SALE_WITH_CONTRACT',
            dealType: 'SALE' as DealType,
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
