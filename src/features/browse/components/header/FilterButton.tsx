import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'

const { button: SIZE, buttonIcon: ICON, badge: BADGE, badgeText } = BROWSE.search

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
  const { color, button, badge } = LOOKS[look]
  return (
    <Pressable
      testID={testID}
      style={({ pressed }) => [s.button, button, pressed && s.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? T.filtersOn(count) : T.filters}
    >
      <Ionicons name="options-outline" size={ICON} color={color} />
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
  button: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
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
  inBox: { top: 4, start: 4, borderColor: Colors.browseField },
  round: { borderRadius: SIZE / 2, backgroundColor: Colors.browseField },
  onRound: { top: -2, start: -2, borderColor: Colors.white },
  count: { ...badgeText, color: Colors.white },
})

const LOOKS = {
  inBox: { color: Colors.primaryStrong, button: null, badge: s.inBox },
  round: { color: Colors.cardTitle, button: s.round, badge: s.onRound },
} as const
