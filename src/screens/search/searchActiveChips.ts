import type { Ionicons } from '@expo/vector-icons'
import { OMAN_GOVERNORATES_INDEXED } from '../../constants/locations'
import { searchConditionLabel } from './searchConditions'
import { DEAL_TYPE_LABELS } from '../../constants/options/dealType'
import {
  ALL_SEARCH_TAB_ID,
  SEARCH_TYPES,
  entityTypeForTab,
  supportsSearchFilter,
  type SearchTabId,
} from './searchTypes'

export type SearchChipKey =
  | 'category'
  | 'governorateId'
  | 'wilayaId'
  | 'minPrice'
  | 'maxPrice'
  | 'condition'
  | 'dealType'

export interface SearchActiveChip {
  key: SearchChipKey
  label: string
  icon?: keyof typeof Ionicons.glyphMap
}

export interface SearchActiveCriteria {
  category: SearchTabId
  minPrice?: number
  maxPrice?: number
  condition?: string
  dealType?: string
  governorateId?: number
  wilayaId?: number
  wilayaName?: string
}

export function buildSearchActiveChips({
  category,
  minPrice,
  maxPrice,
  condition,
  dealType,
  governorateId,
  wilayaId,
  wilayaName,
}: SearchActiveCriteria): SearchActiveChip[] {
  const chips: SearchActiveChip[] = []

  const entityType = category === ALL_SEARCH_TAB_ID ? undefined : entityTypeForTab(category)
  if (entityType) {
    chips.push({ key: 'category', label: SEARCH_TYPES[entityType].label, icon: SEARCH_TYPES[entityType].icon })
  }

  const govName =
    governorateId !== undefined
      ? OMAN_GOVERNORATES_INDEXED.find((g) => g.id === governorateId)?.nameAr
      : undefined
  if (govName) {
    chips.push({ key: 'governorateId', label: govName, icon: 'location-outline' })
    if (wilayaId !== undefined && Number.isFinite(wilayaId)) {
      chips.push({
        key: 'wilayaId',
        label: wilayaName || 'ولاية محددة',
        icon: 'navigate-outline',
      })
    }
  }

  if (minPrice !== undefined) {
    chips.push({ key: 'minPrice', label: `من ${minPrice} ر.ع` })
  }
  if (maxPrice !== undefined) {
    chips.push({ key: 'maxPrice', label: `إلى ${maxPrice} ر.ع` })
  }
  const conditionLabel = searchConditionLabel(category, condition)
  if (conditionLabel) {
    chips.push({ key: 'condition', label: `الحالة: ${conditionLabel}` })
  }
  if (dealType && dealType !== 'ALL' && supportsSearchFilter(category, 'listingType')) {
    chips.push({ key: 'dealType', label: DEAL_TYPE_LABELS[dealType] || dealType })
  }

  return chips
}
