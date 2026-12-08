import React, { useMemo } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { FilterGlassTokens } from '../../constants/filterGlassTokens'
import { PART_CATEGORIES } from '../../constants/parts'
import { SERVICE_TYPES } from '../../constants/services'
import { GlassSegmentedTabs } from '../ui/GlassSegmentedTabs'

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
    label: 'سيارات',
    icon: 'car-sport-outline',
    items: [
      { id: 'all_cars', label: 'كل السيارات', icon: 'car-sport-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      { id: 'SALE', label: 'للبيع', icon: 'pricetag-outline' },
      { id: 'RENTAL', label: 'تأجير سيارات', icon: 'key-outline' },
      { id: 'WANTED', label: 'مطلوب للشراء', icon: 'search-outline' },
    ],
  },
  {
    id: 'buses',
    label: 'حافلات',
    icon: 'bus-outline',
    items: [
      { id: 'all_buses', label: 'كل الحافلات', icon: 'bus-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      { id: 'BUS_SALE', label: 'بيع حافلات', icon: 'pricetag-outline' },
      { id: 'BUS_RENT', label: 'تأجير حافلات', icon: 'key-outline' },
      { id: 'BUS_SALE_WITH_CONTRACT', label: 'عقد تشغيل', icon: 'document-text-outline' },
    ],
  },
  {
    id: 'equipment',
    label: 'معدات ثقيلة',
    icon: 'construct-outline',
    items: [
      { id: 'all_equipment', label: 'كل المعدات', icon: 'construct-outline' },
      ...MY_LISTINGS_STATUS_FILTERS,
      { id: 'EQUIPMENT_SALE', label: 'بيع معدات', icon: 'pricetag-outline' },
      { id: 'EQUIPMENT_RENT', label: 'تأجير معدات', icon: 'key-outline' },
      { id: 'EQUIPMENT_WANTED', label: 'مطلوب معدات', icon: 'search-outline' },
    ],
  },
  {
    id: 'parts',
    label: 'قطع غيار',
    icon: 'settings-outline',
    items: [
      { id: 'all_parts', label: 'كل قطع الغيار', icon: 'settings-outline' },
      ...MY_LISTINGS_NO_DRAFT_STATUS_FILTERS,
      ...PART_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        icon: (c.ionicon ?? 'grid-outline') as keyof typeof Ionicons.glyphMap,
      })),
    ],
  },
  {
    id: 'services',
    label: 'خدمات',
    icon: 'build-outline',
    items: [
      { id: 'all_services', label: 'كل الخدمات', icon: 'build-outline' },
      ...MY_LISTINGS_NO_DRAFT_STATUS_FILTERS,
      ...SERVICE_TYPES.map((t) => ({
        id: t.id,
        label: t.label,
        icon: (t.icon ?? 'build-outline') as keyof typeof Ionicons.glyphMap,
      })),
    ],
  },
]

export interface MyListingsVisualFiltersProps {
  activeCategory: string
  activeSubFilter: string
  onSelectCategory: (id: string) => void
  onSelectSubFilter: (id: string) => void
  counts?: Record<string, number>
  isTransparent?: boolean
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

  const currentTab = useMemo(
    () => MAIN_CATEGORY_TABS.find((t) => t.id === activeCategory) ?? MAIN_CATEGORY_TABS[0],
    [activeCategory]
  )

  return (
    <View testID="visual-filters-base" style={s.container}>
      <View testID="visual-filters-segmented-wrapper" style={s.tabsWrapper}>
        <GlassSegmentedTabs
          testID="my-listings-category-tabs"
          surfaceTestID="my-listings-category-tabs-surface"
          rowTestID="my-listings-category-tabs-row"
          tabs={segmentedTabs}
          selectedKey={activeCategory}
          onSelect={onSelectCategory}
          labelFontSize={12}
          countFontSize={13}
          minimumFontScale={0.72}
          style={s.tabsTrack}
        />
      </View>

      <View testID="visual-filters-content-area" style={s.contentArea}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
        >
        {currentTab.items.map((item) => {
          const isSelected = activeSubFilter === item.id
          const isAllDefault =
            item.id.startsWith('all_') && (activeSubFilter === 'all' || activeSubFilter === item.id)
          const highlighted = isSelected || isAllDefault

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => {
                if (item.id.startsWith('all_')) {
                  onSelectSubFilter('all')
                } else if (activeSubFilter === item.id) {
                  onSelectSubFilter('all')
                } else {
                  onSelectSubFilter(item.id)
                }
              }}
              style={[s.chip, highlighted && s.chipSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected: highlighted }}
              accessibilityLabel={item.label}
            >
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
              <Text style={[s.chipLabel, highlighted && s.chipLabelSelected]} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )
        })}
        </ScrollView>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    backgroundColor: Colors.transparent,
    paddingBottom: Spacing.space3,
  },
  tabsWrapper: {
    marginTop: Spacing.space3,
    marginBottom: Spacing.space3,
    backgroundColor: Colors.transparent,
  },
  tabsTrack: {
    marginHorizontal: Spacing.space2,
  },
  contentArea: {
    paddingTop: 0,
    backgroundColor: Colors.transparent,
  },
  chipsRow: {
    paddingHorizontal: Spacing.space3,
    gap: Spacing.space2,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.infoSoftBg,
  },
  chipLabel: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.text,
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  chipLabelSelected: {
    color: Colors.primary,
  },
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
