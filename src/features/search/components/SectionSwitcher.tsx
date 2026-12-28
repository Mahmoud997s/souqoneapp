import React, { memo, useCallback, useState } from 'react'
import { Pressable, StyleSheet, Text, type LayoutChangeEvent } from 'react-native'
import { SwipeRow } from '../../../components/ui/SwipeRow'
import type { RowPart } from '../../../components/ui/useRowStart'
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

/** Where the search looks: every section, or one. The chosen one is in view however it was chosen. */
export const SectionSwitcher = memo(function SectionSwitcher({ section, onOpen }: SectionSwitcherProps) {
  const [chosen, setChosen] = useState<RowPart | null>(null)
  // With the row's own gap at its ends beside it, so that it does not stand against the screen's edge.
  const measure = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setChosen({ x: layout.x - BROWSE.side, width: layout.width + 2 * BROWSE.side })
  }, [])
  return (
    <SwipeRow testID="search-switcher" keyboardShouldPersistTaps="handled" contentContainerStyle={s.row} shown={chosen}>
      {SEARCH_ORDER.map((id) => {
        const isOn = id === section
        return (
          <Pressable
            key={id}
            testID={`search-section-${id}`}
            style={[s.pill, isOn && s.pillOn]}
            onPress={() => onOpen(id)}
            onLayout={isOn ? measure : undefined}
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
