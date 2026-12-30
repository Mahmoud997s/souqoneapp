import React, { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { PillRow } from '../../../components/ui/PillRow'
import { Spacing } from '../../../constants/spacing'
import type { ListingCounts } from '../../../types/my-listings.types'
import {
  categoryLabel,
  dealPillsOf,
  MY_SECTION_KEYS,
  STATUS_PILLS,
  type CategoryKey,
  type DealKey,
  type StatusKey,
} from '../model/sections'

const CATEGORIES: readonly CategoryKey[] = ['all', ...MY_SECTION_KEYS]

interface MyListingsFiltersProps {
  category: CategoryKey
  status: StatusKey
  deal: DealKey
  /** All the owner's listings, and each section's. None until the server has answered. */
  counts: ListingCounts | undefined
  onCategory: (category: CategoryKey) => void
  onStatus: (status: StatusKey) => void
  onDeal: (deal: DealKey) => void
}

/** The section, then the status, then inside a section that sells or rents, the deal. */
export function MyListingsFilters({ category, status, deal, counts, onCategory, onStatus, onDeal }: MyListingsFiltersProps) {
  const categories = useMemo(
    () =>
      CATEGORIES.map((key) => ({
        key,
        label: categoryLabel(key),
        count: key === 'all' ? counts?.total : counts?.sections[key].total,
      })),
    [counts],
  )
  const deals = dealPillsOf(category)

  return (
    <View style={s.rows}>
      <PillRow testID="my-listings-category" pills={categories} selected={category} onSelect={onCategory} />
      <PillRow testID="my-listings-status" size="small" pills={STATUS_PILLS} selected={status} onSelect={onStatus} />
      {deals ? <PillRow testID="my-listings-deal" size="small" pills={deals} selected={deal} onSelect={onDeal} /> : null}
    </View>
  )
}

const s = StyleSheet.create({
  rows: { gap: Spacing.space2, paddingHorizontal: Spacing.space4 },
})
