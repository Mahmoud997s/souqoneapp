import type { Ionicons } from '@expo/vector-icons'
import { OMAN_GOVERNORATES_INDEXED } from '../../constants/locations'
import {
  ALL_SEARCH_TAB_ID,
  SEARCH_TYPES,
  entityTypeForTab,
  type SearchTabId,
} from './searchTypes'

export type SearchChipKey = 'category' | 'governorateId' | 'minPrice' | 'maxPrice' | 'condition'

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
  governorateId?: number
}

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'جديد',
  USED: 'مستعمل',
}

/**
 * The ONE list of active search filters (D-451 §1). SearchActiveFiltersBar renders these chips
 * and the header filter badge shows `chips.length`, so the two numbers cannot drift apart.
 * The search text is not a filter and never produces a chip.
 */
export function buildSearchActiveChips({
  category,
  minPrice,
  maxPrice,
  condition,
  governorateId,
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
  }

  if (minPrice !== undefined) {
    chips.push({ key: 'minPrice', label: `من ${minPrice} ر.ع` })
  }
  if (maxPrice !== undefined) {
    chips.push({ key: 'maxPrice', label: `إلى ${maxPrice} ر.ع` })
  }
  if (condition && condition !== 'ALL') {
    chips.push({ key: 'condition', label: `الحالة: ${CONDITION_LABELS[condition] || condition}` })
  }

  return chips
}
