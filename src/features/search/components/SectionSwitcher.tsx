import React, { memo } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { SwipeRow } from '../../../components/ui/SwipeRow'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Typography } from '../../../constants/typography'
import { BROWSE } from '../../browse/browseTokens'
import { browseName, type BrowseId } from '../../browse/model/section'
import { SEARCH_ORDER } from '../model/sections'

interface SectionSwitcherProps {
  section: BrowseId
  onOpen: (section: BrowseId) => void
}

/** Where the search looks: every section, or one. */
export const SectionSwitcher = memo(function SectionSwitcher({ section, onOpen }: SectionSwitcherProps) {
  return (
    <SwipeRow testID="search-switcher" keyboardShouldPersistTaps="handled" contentContainerStyle={s.row}>
      {SEARCH_ORDER.map((id) => {
        const isOn = id === section
        return (
          <Pressable
            key={id}
            testID={`search-section-${id}`}
            style={[s.pill, isOn && s.pillOn]}
            onPress={() => onOpen(id)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected: isOn }}
          >
            <Text style={[s.text, isOn && s.textOn]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {browseName(id)}
            </Text>
          </Pressable>
        )
      })}
    </SwipeRow>
  )
})

const s = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: BROWSE.side, paddingBottom: 6 },
  pill: {
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pillOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  text: { ...Typography.label.bold, color: Colors.cardBody, writingDirection: 'rtl' },
  textOn: { color: Colors.white },
})
