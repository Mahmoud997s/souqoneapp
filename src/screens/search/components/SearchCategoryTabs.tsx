import React from 'react'
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Platform,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { TopBarTokens } from '../../../constants/topBarTokens'
import { PhysicalHorizontalTrack } from '../../../components/ui/PhysicalHorizontalTrack'
import { CategoryFilterType } from '../../../hooks/useSearchLogic'
import {
  ALL_SEARCH_TAB_ID,
  ALL_SEARCH_TAB_LABEL,
  SEARCH_ENTITY_TYPES,
  SEARCH_TYPES,
} from '../searchTypes'

interface CategoryTabItem {
  id: CategoryFilterType
  label: string
  icon: keyof typeof Ionicons.glyphMap
}

/** «الكل» first, then one tab per entry of the search type registry (D-451 §2). */
export const SEARCH_CATEGORY_TABS: CategoryTabItem[] = [
  { id: ALL_SEARCH_TAB_ID, label: ALL_SEARCH_TAB_LABEL, icon: 'grid-outline' },
  ...SEARCH_ENTITY_TYPES.map((type) => ({
    id: SEARCH_TYPES[type].tabId,
    label: SEARCH_TYPES[type].label,
    icon: SEARCH_TYPES[type].icon,
  })),
]

export const CATEGORIES = SEARCH_CATEGORY_TABS

/** Lifts the 28pt tab (16 line + 2x6 padding) to a 44pt vertical touch target. */
const TAB_HIT_SLOP = { top: 8, bottom: 8, left: 0, right: 0 }

interface SearchCategoryTabsProps {
  selectedCategory: CategoryFilterType
  onSelectCategory: (category: CategoryFilterType) => void
}

/**
 * SearchCategoryTabs
 * Quick category tabs for SearchScreen matching the segmented tab styling
 * of MyListingsVisualFilters / VisualFiltersBase (D-163d).
 *
 * - The tabs scroll on PhysicalHorizontalTrack (the same RTL-independent track VisualFiltersBase
 *   uses for 4+ tabs): it is anchored to the physical right, so it opens on «الكل» with nothing
 *   clipped. A horizontal ScrollView under forceRTL opened at the wrong end (D-451 §2).
 * - Active tab: white background with subtle shadow, primaryText text and icon (>= 4.5:1).
 * - Inactive tab: transparent background, slateSecondary text (6.92:1 on the #f1f5f9 track).
 */
export const SearchCategoryTabs = React.memo(function SearchCategoryTabs({
  selectedCategory,
  onSelectCategory,
}: SearchCategoryTabsProps) {
  return (
    <View style={s.wrapper}>
      <View style={s.segmentedTrack} testID="search-category-track">
        <PhysicalHorizontalTrack minHeight={28} contentContainerStyle={s.trackContent}>
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id
            return (
              <TouchableOpacity
                key={cat.id}
                testID={`category-tab-${cat.id}`}
                style={[s.tab, isActive ? s.tabActive : s.tabInactive]}
                onPress={() => onSelectCategory(cat.id)}
                activeOpacity={0.7}
                hitSlop={TAB_HIT_SLOP}
                accessibilityRole="button"
                accessibilityLabel={cat.label}
                accessibilityState={{ selected: isActive }}
              >
                <Ionicons
                  name={cat.icon}
                  size={14}
                  color={isActive ? Colors.primaryText : Colors.slateSecondary}
                  style={s.tabIcon}
                />
                <Text
                  testID={`category-tab-text-${cat.id}`}
                  style={[s.tabText, isActive ? s.tabTextActive : s.tabTextInactive]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </PhysicalHorizontalTrack>
      </View>
    </View>
  )
})

const s = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Spacing.space2,
  },
  segmentedTrack: {
    marginHorizontal: Spacing.space4,
    backgroundColor: TopBarTokens.categoryTrackBg,
    borderRadius: 8,
    padding: 3,
    overflow: 'hidden',
  },
  trackContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 5,
  },
  tabInactive: {
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: TopBarTokens.categoryTabBg,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primaryDark,
        shadowOffset: { width: 0, height: 1.5 },
        shadowOpacity: 0.12,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  tabIcon: {
    marginEnd: 2,
  },
  tabText: {
    fontFamily: 'Almarai_700Bold',
    textAlign: 'center',
    writingDirection: 'rtl',
    fontSize: 11.5,
    lineHeight: 16,
  },
  tabTextInactive: {
    fontFamily: 'Almarai_700Bold',
    color: Colors.slateSecondary,
  },
  tabTextActive: {
    fontFamily: 'Almarai_800ExtraBold',
    color: Colors.primaryText,
  },
})
