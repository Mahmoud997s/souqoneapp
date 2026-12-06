import type { Ionicons } from '@expo/vector-icons'
import { OMAN_GOVERNORATES_INDEXED } from '../../constants/locations'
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
  | 'listingType'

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
  listingType?: string
  governorateId?: number
  wilayaId?: number
  wilayaName?: string
}

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'جديد',
  LIKE_NEW: 'شبه جديد',
  USED: 'مستعمل',
}

const LISTING_TYPE_LABELS: Record<string, string> = {
  SALE: 'بيع',
  RENTAL: 'إيجار',
}

/**
 * The ONE list of active search filters (D-451 §1, D-453 §5). SearchActiveFiltersBar renders these chips
 * and the header filter badge shows `chips.length`, so the two numbers cannot drift apart.
 * The search text is not a filter and never produces a chip.
 */
export function buildSearchActiveChips({
  category,
  minPrice,
  maxPrice,
  condition,
  listingType,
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
  if (condition && condition !== 'ALL' && supportsSearchFilter(category, 'condition')) {
    chips.push({ key: 'condition', label: `الحالة: ${CONDITION_LABELS[condition] || condition}` })
  }
  if (listingType && listingType !== 'ALL' && supportsSearchFilter(category, 'listingType')) {
    chips.push({ key: 'listingType', label: LISTING_TYPE_LABELS[listingType] || listingType })
  }

  return chips
}
