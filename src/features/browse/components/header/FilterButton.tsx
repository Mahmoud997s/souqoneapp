import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import { FilterIcon } from './FilterIcon'

const { search: SEARCH, pinned: PINNED, touch: TOUCH } = BROWSE
const { badge: BADGE, badgeText } = SEARCH

interface FilterButtonProps {
  testID: string
  /** How many filters are on. */
  count: number
  /** Inside the page's search box, or a round one beside the pinned search. */
  look: keyof typeof LOOKS
  onPress: () => void
}

/** Opens the filters' sheet, and says how many are on. */
export function FilterButton({ testID, count, look, onPress }: FilterButtonProps) {
  const { color, icon, button, badge } = LOOKS[look]
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, button, pressed && s.pressed]}
      onPress={onPress}
      hitSlop={TOUCH.pinned}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? T.filtersOn(count) : T.filters}
    >
      <FilterIcon color={color} size={icon} />
      {count > 0 && (
        <View style={[s.badge, badge]}>
          <Text style={s.count} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {count}
          </Text>
        </View>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.95 }] },
  badge: {
    position: 'absolute',
    minWidth: BADGE,
    height: BADGE,
    paddingHorizontal: 4,
    borderRadius: BADGE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryStrong,
  },
  inBox: { width: SEARCH.button, height: SEARCH.button },
  onBox: { top: 4, start: 4, borderColor: Colors.white },
  round: {
    width: PINNED.button,
    height: PINNED.button,
    borderRadius: PINNED.button / 2,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  onRound: { top: -6, start: -6, borderColor: Colors.cardMintSurface },
  count: { ...badgeText, color: Colors.white },
})

const LOOKS = {
  inBox: { color: Colors.primaryStrong, icon: SEARCH.buttonIcon, button: s.inBox, badge: s.onBox },
  round: { color: Colors.cardTitle, icon: PINNED.icon, button: s.round, badge: s.onRound },
} as const
