import React from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Radius } from '../../../constants/radius'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { whiteBarSpace } from '../../../constants/whiteBar'
import { CategoryFilterType } from '../../../hooks/useSearchLogic'
import { createShadow } from '../../../constants/shadows'

export const TRENDING_KEYWORDS = [
  'تويوتا لاندكروزر',
  'لكزس LX',
  'قطع غيار أصلية',
  'باص نيسان سيفيليان',
  'معدات حفر وبناء',
  'عقود إيجار سنوية',
]

export interface QuickCategoryItem {
  id: CategoryFilterType
  label: string
  icon: keyof typeof Ionicons.glyphMap
}

export const QUICK_CATEGORIES: QuickCategoryItem[] = [
  { id: 'cars', label: SECTION_NAMES.cars, icon: 'car-sport' },
  { id: 'parts', label: SECTION_NAMES.parts, icon: 'construct' },
  { id: 'buses', label: SECTION_NAMES.buses, icon: 'bus' },
  { id: 'equipment', label: SECTION_NAMES.equipment, icon: 'hardware-chip' },
  { id: 'services', label: SECTION_NAMES.services, icon: 'hammer' },
]

interface SearchInitialStateProps {
  searchHistory: string[]
  onSelectTerm: (term: string) => void
  onRemoveHistoryItem: (term: string) => void
  onClearHistory: () => void
  onSelectCategory: (category: CategoryFilterType) => void
}

export const SearchInitialState = React.memo(function SearchInitialState({
  searchHistory,
  onSelectTerm,
  onRemoveHistoryItem,
  onClearHistory,
  onSelectCategory,
}: SearchInitialStateProps) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={[s.content, { paddingBottom: whiteBarSpace(insets.bottom) }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── 1. Recent Searches ── */}
      {searchHistory.length > 0 && (
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View style={s.sectionTitleRow}>
              <Ionicons name="time-outline" size={17} color={Colors.primary} />
              <Text style={s.sectionTitle}>عمليات البحث الأخيرة</Text>
            </View>
            <TouchableOpacity onPress={onClearHistory} hitSlop={8}>
              <Text style={s.clearBtnText}>مسح الكل</Text>
            </TouchableOpacity>
          </View>

          <View style={s.chipsRow}>
            {searchHistory.map((item, index) => (
              <View key={`${item}-${index}`} style={s.historyChip}>
                <TouchableOpacity
                  style={s.historyChipBtn}
                  onPress={() => onSelectTerm(item)}
                  activeOpacity={0.7}
                >
                  <Text style={s.historyChipText} numberOfLines={1}>
                    {item}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onRemoveHistoryItem(item)}
                  hitSlop={6}
                  style={s.chipRemoveBtn}
                >
                  <Ionicons name="close" size={13} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* ── 2. Trending Searches ── */}
      <View style={s.section}>
        <View style={s.sectionHeader}>
          <View style={s.sectionTitleRow}>
            <Ionicons name="flame" size={18} color={Colors.orangePrimary} />
            <Text style={s.sectionTitle}>الأكثر بحثاً في السوق</Text>
          </View>
        </View>

        <View style={s.chipsRow}>
          {TRENDING_KEYWORDS.map((keyword, index) => (
            <TouchableOpacity
              key={`${keyword}-${index}`}
              style={s.trendingChip}
              onPress={() => onSelectTerm(keyword)}
              activeOpacity={0.7}
            >
              <Ionicons name="trending-up-outline" size={13} color={Colors.primary} style={{ marginRight: 4 }} />
              <Text style={s.trendingChipText}>{keyword}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── 3. Quick Category Navigation ── */}
      <View style={s.section}>
        <View style={s.sectionHeader}>
          <View style={s.sectionTitleRow}>
            <Ionicons name="grid-outline" size={17} color={Colors.primary} />
            <Text style={s.sectionTitle}>تصفح حسب القسم</Text>
          </View>
        </View>

        <View style={s.categoriesGrid}>
          {QUICK_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={s.categoryCard}
              onPress={() => onSelectCategory(cat.id)}
              activeOpacity={0.7}
            >
              <View style={s.categoryIconBox} testID={`quick-category-icon-box-${cat.id}`}>
                <Ionicons
                  testID={`quick-category-icon-${cat.id}`}
                  name={cat.icon}
                  size={22}
                  color={Colors.primary}
                />
              </View>
              <Text style={s.categoryLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  )
})

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.space4,
    gap: 22,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.space4,
    borderWidth: 1,
    borderColor: Colors.slateSubtleBg,
    ...createShadow({ color: Colors.shadowBlack, offsetY: 1, opacity: 0.03, radius: 3, elevation: 1, tintAndroid: true }),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: 20,
    color: Colors.text,
  },
  clearBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.textMuted,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.slateSubtleBg,
    borderRadius: Radius.pill,
    paddingRight: 12,
    paddingLeft: 6,
    paddingVertical: 6,
  },
  historyChipBtn: {
    maxWidth: 180,
  },
  historyChipText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: Colors.text,
  },
  chipRemoveBtn: {
    padding: 3,
    marginRight: 4,
  },
  trendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryTintBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  trendingChipText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 17,
    color: Colors.primaryText,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    width: '31.3%',
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  categoryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primaryTintBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryLabel: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.text,
    textAlign: 'center',
  },
})
