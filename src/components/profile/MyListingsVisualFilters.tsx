import React, { useMemo } from 'react'
import { View, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'
import { Typography } from '../../constants/typography'
import { PART_CATEGORIES } from '../../constants/parts'
import { SECTION_NAMES } from '../../constants/sectionNames'
import { SERVICE_TYPES } from '../../constants/services'
import {
  OPERATOR_AVAILABILITY_LABELS,
  OPERATOR_AVAILABLE_SUB_FILTER,
  OPERATOR_UNAVAILABLE_SUB_FILTER,
} from '../../constants/operators'
import { DEAL_TYPE_LABELS, DealType, getBusDealFilterOptions } from '../../constants/options/dealType'
import { GlassSegmentedTabs } from '../ui/GlassSegmentedTabs'
import {
  VisualFiltersBase,
  VisualFilterTab,
} from '../ui/VisualFiltersBase'

export interface SubFilterItem {
  id: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
}

export interface CategoryTabItem {
  id: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
  items: SubFilterItem[]
}

/**
 * Shared status sub-filters reused across My Listings category tabs.
 */
function getBusDealIcon(
  hasContract: boolean | undefined,
  dealType: DealType
): 'document-text-outline' | 'key-outline' | 'pricetag-outline' {
  if (hasContract) return 'document-text-outline'
  if (dealType === 'RENTAL') return 'key-outline'
  return 'pricetag-outline'
}

export const MY_LISTINGS_STATUS_FILTERS: readonly SubFilterItem[] = [
  { id: 'ACTIVE', label: 'نشط', icon: 'checkmark-circle-outline' },
  { id: 'DRAFT', label: 'مسودة', icon: 'document-outline' },
  { id: 'ARCHIVED', label: 'مؤرشف', icon: 'archive-outline' },
  { id: 'EXPIRED', label: 'منتهي', icon: 'time-outline' },
]

const MY_LISTINGS_NO_DRAFT_STATUS_FILTERS = MY_LISTINGS_STATUS_FILTERS.filter(
  (item) => item.id !== 'DRAFT'
)

/**
 * Main category tabs & sub-filters aligned with marketplace entities and status normalization
 */
export const MAIN_CATEGORY_TABS: CategoryTabItem[] = [
  {
    id: 'all',
    label: 'الكل',
    icon: 'grid-outline',
    items: [
      { id: 'all_items', label: 'جميع الإعلانات', icon: 'apps-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
    ],
  },
  {
    id: 'cars',
    label: SECTION_NAMES.cars,
    icon: 'car-sport-outline',
    items: [
      { id: 'all_cars', label: 'كل السيارات', icon: 'car-sport-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      { id: 'SALE', label: DEAL_TYPE_LABELS.SALE, icon: 'pricetag-outline' },
      { id: 'RENTAL', label: DEAL_TYPE_LABELS.RENTAL, icon: 'key-outline' },
      { id: 'WANTED', label: DEAL_TYPE_LABELS.WANTED, icon: 'search-outline' },
    ],
  },
  {
    id: 'buses',
    label: SECTION_NAMES.buses,
    icon: 'bus-outline',
    items: [
      { id: 'all_buses', label: 'كل الحافلات', icon: 'bus-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      ...getBusDealFilterOptions().map((opt) => ({
        id: opt.id,
        label: opt.label,
        icon: getBusDealIcon(opt.hasContract, opt.dealType),
      })),
    ],
  },
  {
    id: 'equipment',
    label: SECTION_NAMES.equipment,
    icon: 'construct-outline',
    items: [
      { id: 'all_equipment', label: 'كل المعدات', icon: 'construct-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      { id: 'SALE', label: DEAL_TYPE_LABELS.SALE, icon: 'pricetag-outline' },
      { id: 'RENTAL', label: DEAL_TYPE_LABELS.RENTAL, icon: 'key-outline' },
      { id: 'WANTED', label: DEAL_TYPE_LABELS.WANTED, icon: 'search-outline' },
    ],
  },
  {
    id: 'parts',
    label: SECTION_NAMES.parts,
    icon: 'settings-outline',
    items: [
      { id: 'all_parts', label: 'كل قطع الغيار', icon: 'settings-outline' },
      ...MY_LISTINGS_NO_DRAFT_STATUS_FILTERS,
      ...PART_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        icon: c.ionicon,
      })),
    ],
  },
  {
    id: 'services',
    label: SECTION_NAMES.services,
    icon: 'build-outline',
    items: [
      { id: 'all_services', label: 'كل الخدمات', icon: 'build-outline' },
      ...MY_LISTINGS_NO_DRAFT_STATUS_FILTERS,
      ...SERVICE_TYPES.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
      })),
    ],
  },
  {
    id: 'operators',
    label: SECTION_NAMES.operators,
    icon: 'person-outline',
    items: [
      { id: 'all_operators', label: 'كل المشغلين', icon: 'person-outline' },
      { id: OPERATOR_AVAILABLE_SUB_FILTER, label: OPERATOR_AVAILABILITY_LABELS.AVAILABLE, icon: 'checkmark-circle-outline' },
      { id: OPERATOR_UNAVAILABLE_SUB_FILTER, label: OPERATOR_AVAILABILITY_LABELS.UNAVAILABLE, icon: 'pause-circle-outline' },
    ],
  },
]

export interface MyListingsVisualFiltersProps {
  activeCategory: string
  activeSubFilter: string
  onSelectCategory: (id: string) => void
  onSelectSubFilter: (id: string) => void
  counts?: Record<string, number>
}

export function MyListingsVisualFilters({
  activeCategory,
  activeSubFilter,
  onSelectCategory,
  onSelectSubFilter,
  counts,
}: MyListingsVisualFiltersProps) {
  const segmentedTabs = useMemo(
    () =>
      MAIN_CATEGORY_TABS.map((cat) => ({
        key: cat.id,
        label: cat.label,
        count: counts?.[cat.id] ?? 0,
        flexWeight: cat.id === 'all' ? 0.8 : 1,
        accessibilityLabel: counts ? `${cat.label}، ${counts[cat.id] ?? 0}` : cat.label,
      })),
    [counts]
  )

  const tabs: VisualFilterTab<string>[] = useMemo(
    () =>
      MAIN_CATEGORY_TABS.map((cat) => ({
        id: cat.id,
        label: cat.label,
        icon: cat.icon,
        items: cat.items,
        rows: 1,
        hideViewAll: true,
        getItemProps: (item: SubFilterItem) => {
          const isSelected = activeSubFilter === item.id
          const isAllDefault =
            item.id.startsWith('all_') && (activeSubFilter === 'all' || activeSubFilter === item.id)
          const highlighted = isSelected || isAllDefault

          return {
            id: item.id,
            label: item.label,
            isSelected: highlighted,
            icon: (
              <View
                style={[
                  s.glassmorphicIconBox,
                  highlighted && s.glassmorphicIconBoxSelected,
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={11}
                  color={highlighted ? Colors.white : Colors.textMuted}
                />
              </View>
            ),
            onPress: () => {
              if (item.id.startsWith('all_')) {
                onSelectSubFilter('all')
              } else if (activeSubFilter === item.id) {
                onSelectSubFilter('all')
              } else {
                onSelectSubFilter(item.id)
              }
            },
          }
        },
      })),
    [activeSubFilter, onSelectSubFilter]
  )

  return (
    <VisualFiltersBase
      tabs={tabs}
      activeTab={activeCategory}
      onTabChange={onSelectCategory}
      renderSegmentedTabs={() => (
        <GlassSegmentedTabs
          testID="my-listings-category-tabs"
          surfaceTestID="my-listings-category-tabs-surface"
          rowTestID="my-listings-category-tabs-row"
          tabs={segmentedTabs}
          selectedKey={activeCategory}
          onSelect={onSelectCategory}
          labelText={Typography.small.bold}
          countText={Typography.label.bold}
        />
      )}
    />
  )
}

const s = StyleSheet.create({
  glassmorphicIconBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: FilterGlassTokens.card.iconTileBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassmorphicIconBoxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
})
