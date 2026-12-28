import React from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { Typography } from '../../../constants/typography'
import { BROWSE } from '../../browse/browseTokens'
import type { SearchPlace } from '../../browse/components/BrowseView'
import type { BrowseScrollValues } from '../../browse/hooks/useBrowseScroll'
import type { BrowseId } from '../../browse/model/section'
import { LEAST_LETTERS, useSuggestions, type Suggestion } from '../hooks/useSuggestions'
import { SEARCH_TEXTS as T } from '../searchTexts'
import { RecentChips } from './RecentSearches'

interface SuggestionsProps {
  /** Under which of the page's two searches it hangs. */
  place: SearchPlace
  scroll: BrowseScrollValues
  section: BrowseId
  typed: string
  onPick: (words: string) => void
}

/** What stands over the page while its search is being written in: the words searched before, or suggestions. */
export function Suggestions({ place, scroll, section, typed, onPick }: SuggestionsProps) {
  const { searchBottom, scrollY } = scroll
  const under = useAnimatedStyle(() => ({ top: place === 'head' ? searchBottom.value - scrollY.value : BROWSE.pinned.height }))
  const term = typed.trim()
  return (
    <Animated.View style={[s.panel, under]} testID="search-suggestions">
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {term.length < LEAST_LETTERS ? (
          <RecentChips onPick={onPick} />
        ) : (
          <Matches section={section} term={term} onPick={onPick} />
        )}
      </ScrollView>
    </Animated.View>
  )
}

/** The words as written, then the titles of ads that match them. */
function Matches({ section, term, onPick }: { section: BrowseId; term: string; onPick: (words: string) => void }) {
  const { items, isLoading, isError, retry } = useSuggestions(term, section)
  return (
    <>
      <Pressable testID="search-suggestion-typed" style={s.row} onPress={() => onPick(term)} accessibilityRole="button">
        <Ionicons name="search-outline" size={18} color={Colors.primaryStrong} />
        <Text style={[s.title, s.typed]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {T.searchFor(term)}
        </Text>
      </Pressable>
      {items.map((item) => (
        <Row key={item.id} item={item} isNamed={section === 'all'} onPick={onPick} />
      ))}
      {isLoading && (
        <View style={s.row} testID="search-suggestions-loading" accessibilityRole="progressbar">
          <ActivityIndicator size="small" color={Colors.primaryStrong} />
          <Text style={s.note} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {T.suggesting}
          </Text>
        </View>
      )}
      {isError && (
        <View style={s.row} testID="search-suggestions-error">
          <Text style={[s.note, s.grow]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {T.suggestFailed}
          </Text>
          <Pressable testID="search-suggestions-retry" style={s.retry} onPress={retry} hitSlop={8} accessibilityRole="button">
            <Text style={s.retryText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {T.retry}
            </Text>
          </Pressable>
        </View>
      )}
    </>
  )
}

/** One title, with its section's name where every section answers. */
function Row({ item, isNamed, onPick }: { item: Suggestion; isNamed: boolean; onPick: (words: string) => void }) {
  return (
    <Pressable testID="search-suggestion" style={s.row} onPress={() => onPick(item.title)} accessibilityRole="button">
      <Ionicons name="search-outline" size={18} color={Colors.cardSecondary} />
      <Text style={s.title} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {item.title}
      </Text>
      {isNamed && item.section && (
        <Text style={s.chip} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {SECTION_NAMES[item.section]}
        </Text>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: Colors.white },
  row: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: BROWSE.side,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.homeEdge,
  },
  grow: { flex: 1 },
  title: { flex: 1, ...Typography.body.regular, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  typed: { color: Colors.primaryStrong },
  note: { ...Typography.label.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  chip: {
    ...Typography.small.bold,
    color: Colors.cardSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: Colors.page,
  },
  retry: { minHeight: 36, justifyContent: 'center' },
  retryText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
