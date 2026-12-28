import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SwipeRow } from '../../../components/ui/SwipeRow'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { useSearchHistory } from '../../../hooks/useSearchHistory'
import { BROWSE } from '../../browse/browseTokens'
import type { BrowseActions } from '../../browse/hooks/useBrowseState'
import { activeKeys } from '../../browse/model/filterRules'
import type { BrowseState } from '../../browse/model/filters'
import { SEARCH_TEXTS as T } from '../searchTexts'

/** The words searched before. A tap on one sends it. */
export function RecentChips({ onPick }: { onPick: (term: string) => void }) {
  const { history, removeSearch, clearHistory } = useSearchHistory()
  if (history.length === 0) return null
  return (
    <View testID="search-recent">
      <View style={s.heading}>
        <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.recent}
        </Text>
        <Pressable testID="search-recent-clear" style={s.clear} onPress={clearHistory} hitSlop={8} accessibilityRole="button">
          <Text style={s.clearText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {T.clearRecent}
          </Text>
        </Pressable>
      </View>
      <SwipeRow keyboardShouldPersistTaps="handled" contentContainerStyle={s.row}>
        {history.map((term) => (
          <View key={term} style={s.chip}>
            <Pressable testID={`search-recent-${term}`} style={s.pick} onPress={() => onPick(term)} accessibilityRole="button">
              <Ionicons name="search-outline" size={14} color={Colors.cardSecondary} />
              <Text style={s.term} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {term}
              </Text>
            </Pressable>
            <Pressable
              testID={`search-recent-remove-${term}`}
              style={s.remove}
              onPress={() => void removeSearch(term)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={T.removeRecent(term)}
            >
              <Ionicons name="close" size={14} color={Colors.cardSecondary} />
            </Pressable>
          </View>
        ))}
      </SwipeRow>
    </View>
  )
}

/** Under the search of «all», while nothing is written or narrowed. */
export function RecentSearches({ state, actions }: { state: BrowseState; actions: BrowseActions }) {
  if (state.text || activeKeys(state.filters).length > 0) return null
  return <RecentChips onPick={actions.submitText} />
}

const s = StyleSheet.create({
  heading: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: BROWSE.side,
  },
  title: { ...Typography.lead.bold, color: Colors.cardTitle, writingDirection: 'rtl' },
  clear: { minHeight: 36, justifyContent: 'center' },
  clearText: { ...Typography.small.bold, color: Colors.dangerDeep, writingDirection: 'rtl' },
  row: { gap: 8, paddingHorizontal: BROWSE.side, paddingTop: 6, paddingBottom: 14 },
  chip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pick: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, paddingStart: 14, paddingEnd: 6 },
  term: { maxWidth: 180, ...Typography.label.bold, color: Colors.cardBody, writingDirection: 'rtl' },
  remove: { height: '100%', justifyContent: 'center', paddingStart: 4, paddingEnd: 12 },
})
