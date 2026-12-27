import React, { memo } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Shine } from '../../../../components/states/Shine'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import type { FilterKey } from '../../model/filters'
import type { Chip } from '../../model/pills'

const { results: RESULTS } = BROWSE

interface ResultsRowProps {
  /** "124 سيارة", or null while the ads come. */
  count: string | null
  /** The order of the ads, where there is more than one. */
  sort?: string
  chips: readonly Chip[]
  onSort: () => void
  onClear: (key: FilterKey) => void
  onClearAll: () => void
  onLayout: (event: LayoutChangeEvent) => void
}

/** How many ads there are and in what order, over the filters that are on. */
export const ResultsRow = memo(function ResultsRow({ count, sort, chips, onSort, onClear, onClearAll, onLayout }: ResultsRowProps) {
  return (
    <View style={s.block} onLayout={onLayout} testID="browse-results">
      <View style={s.row}>
        <View accessibilityLiveRegion="polite">
          {count === null ? (
            <Shine>
              <View style={s.loading} testID="browse-count-loading" />
            </Shine>
          ) : (
            <Text style={s.count} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale} testID="browse-count">
              {count}
            </Text>
          )}
        </View>
        {sort && (
          <Pressable
            testID="browse-sort"
            style={s.sort}
            onPress={onSort}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={`${T.sort}، ${sort}`}
          >
            <Ionicons name="swap-vertical" size={16} color={Colors.primaryStrong} />
            <Text style={s.sortText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {sort}
            </Text>
          </Pressable>
        )}
      </View>
      {chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips} contentContainerStyle={s.chipsRow}>
          {chips.map(({ key, label }) => (
            <Pressable
              key={key}
              testID={`browse-chip-${key}`}
              style={s.chip}
              onPress={() => onClear(key)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={T.takeOff(label)}
            >
              <Text style={s.chipText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {label}
              </Text>
              <Ionicons name="close" size={14} color={Colors.primaryStrong} />
            </Pressable>
          ))}
          <Pressable testID="browse-clear-all" style={s.clearAll} onPress={onClearAll} hitSlop={6} accessibilityRole="button">
            <Text style={s.clearAllText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {T.clearAll}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  )
})

const s = StyleSheet.create({
  block: { paddingBottom: RESULTS.after },
  row: {
    minHeight: RESULTS.row,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: BROWSE.side,
  },
  loading: { width: 92, height: 16, borderRadius: 6, backgroundColor: Colors.homeLoading },
  count: { ...RESULTS.count, color: Colors.cardTitle, writingDirection: 'rtl' },
  sort: { minHeight: RESULTS.row, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sortText: { ...RESULTS.sort, color: Colors.cardBody, writingDirection: 'rtl' },
  chips: { marginTop: RESULTS.chipsTop },
  chipsRow: { alignItems: 'center', gap: RESULTS.chipGap, paddingHorizontal: BROWSE.side },
  chip: {
    height: RESULTS.chip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingStart: 12,
    paddingEnd: 8,
    borderRadius: RESULTS.chip / 2,
    backgroundColor: Colors.cardMintSurface,
  },
  chipText: { ...RESULTS.sort, color: Colors.primaryStrong, writingDirection: 'rtl' },
  clearAll: { height: RESULTS.chip, justifyContent: 'center', paddingHorizontal: 8 },
  clearAllText: { ...RESULTS.sort, color: Colors.dangerDeep, writingDirection: 'rtl' },
})
