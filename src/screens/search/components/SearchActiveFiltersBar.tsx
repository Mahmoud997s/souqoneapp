import React from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Radius } from '../../../constants/radius'
import type { SearchActiveChip, SearchChipKey } from '../../../utils/search/searchActiveChips'

interface SearchActiveFiltersBarProps {
  /** From buildSearchActiveChips: the same array that feeds the header filter badge. */
  chips: SearchActiveChip[]
  onRemoveFilter: (key: SearchChipKey) => void
  onClearAll: () => void
}

/** Hit slop that lifts the 17pt remove control (13 icon + 2x2 padding) to a 45pt target. */
const REMOVE_HIT_SLOP = { top: 14, bottom: 14, left: 14, right: 14 }
/** Hit slop that lifts the 24pt «مسح الكل» control (16 line + 2x4 padding) to a 44pt target. */
const CLEAR_ALL_HIT_SLOP = { top: 10, bottom: 10, left: 6, right: 6 }

export const SearchActiveFiltersBar = React.memo(function SearchActiveFiltersBar({
  chips,
  onRemoveFilter,
  onClearAll,
}: SearchActiveFiltersBarProps) {
  if (chips.length === 0) return null

  return (
    <View style={s.wrapper} testID="search-active-filters-bar">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.container}
      >
        {chips.map((chip) => (
          <View key={chip.key} style={s.pill} testID={`search-active-chip-${chip.key}`}>
            {chip.icon ? <Ionicons name={chip.icon} size={13} color={Colors.primaryText} /> : null}
            <Text style={s.pillText}>{chip.label}</Text>
            <TouchableOpacity
              testID={`search-active-chip-remove-${chip.key}`}
              onPress={() => onRemoveFilter(chip.key)}
              hitSlop={REMOVE_HIT_SLOP}
              style={s.removeBtn}
              accessibilityRole="button"
              accessibilityLabel={`إزالة ${chip.label}`}
            >
              <Ionicons name="close" size={13} color={Colors.primaryText} />
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity
          testID="search-active-filters-clear-all"
          onPress={onClearAll}
          style={s.clearAllBtn}
          hitSlop={CLEAR_ALL_HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel="مسح الكل"
        >
          <Text style={s.clearAllText}>مسح الكل</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
})

const s = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.surface,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.slateSubtleBg,
  },
  container: {
    paddingHorizontal: Spacing.space4,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryTintBg,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 6,
  },
  pillText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primaryText,
  },
  removeBtn: {
    padding: 2,
  },
  clearAllBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearAllText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.error,
  },
})
