import React, { useCallback, useContext } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { SECTION_NAMES } from '../../../constants/sectionNames'
import { Typography } from '../../../constants/typography'
import { formatNumberWestern } from '../../../utils/numberFormat'
import { BROWSE } from '../../browse/browseTokens'
import { BrowseCard } from '../../browse/components/BrowseCard'
import type { SectionPeek } from '../../browse/model/section'
import { SEARCH_TEXTS as T } from '../searchTexts'
import { OpenSection } from './searchSections'

/** A section's name, its first ads, and the way to the rest of them when there are more. */
export function SectionPeekRow({ row: { peek, total, items } }: { row: SectionPeek }) {
  const open = useContext(OpenSection)
  const viewAll = useCallback(() => open(peek), [open, peek])
  const name = SECTION_NAMES[peek]
  const count = formatNumberWestern(total)
  const hasMore = total > items.length
  return (
    <View testID={`search-peek-${peek}`}>
      <View style={s.heading}>
        <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {`${name} (${count})`}
        </Text>
        {hasMore && (
          <Pressable testID={`search-view-all-${peek}`} style={s.link} onPress={viewAll} hitSlop={8} accessibilityRole="button">
            <Text style={s.linkText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {T.viewAll}
            </Text>
          </Pressable>
        )}
      </View>
      {items.map((item) => (
        <BrowseCard key={item.id} item={item} />
      ))}
      {hasMore && (
        <Pressable testID={`search-view-all-in-${peek}`} style={s.button} onPress={viewAll} accessibilityRole="button">
          <Text style={s.linkText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {T.viewAllIn(name, count)}
          </Text>
        </Pressable>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  heading: {
    minHeight: 36,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: BROWSE.side,
  },
  title: { ...Typography.title.heavy, color: Colors.cardTitle, writingDirection: 'rtl' },
  link: { minHeight: 36, justifyContent: 'center' },
  linkText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
  button: {
    height: 48,
    marginHorizontal: BROWSE.side,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
})
