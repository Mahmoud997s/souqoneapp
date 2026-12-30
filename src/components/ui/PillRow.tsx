import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { SwipeRow } from './SwipeRow'

const HEIGHT = 32
const SMALL_HEIGHT = 29

interface Pill<K extends string> {
  key: K
  label: string
  /** How many stand behind it. */
  count?: number
}

interface PillRowProps<K extends string> {
  testID: string
  /** A second choice under another row: lower, and tinted rather than filled when chosen. */
  size?: 'small'
  pills: readonly Pill<K>[]
  selected: K
  onSelect: (key: K) => void
}

/** The sections or filters of a list, in one line that swipes. Each pill's testID is the row's, then its key. */
export function PillRow<K extends string>({ testID, size, pills, selected, onSelect }: PillRowProps<K>) {
  const isSmall = size === 'small'
  return (
    <SwipeRow testID={testID} style={s.row} contentContainerStyle={s.content}>
      {pills.map(({ key, label, count }) => {
        const isOn = key === selected
        return (
          <Pressable
            key={key}
            testID={`${testID}-${key}`}
            style={[s.pill, isSmall && s.small, isOn && (isSmall ? s.smallOn : s.pillOn)]}
            onPress={() => onSelect(key)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={count === undefined ? label : `${label}، ${count}`}
            accessibilityState={{ selected: isOn }}
          >
            <Text style={[s.label, isOn && (isSmall ? s.smallOnText : s.on)]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {label}
            </Text>
            {count === undefined ? null : (
              <Text style={[s.count, isOn && s.on]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
                {count}
              </Text>
            )}
          </Pressable>
        )
      })}
    </SwipeRow>
  )
}

const s = StyleSheet.create({
  // It runs to the screen's edges, past the page's own padding.
  row: { flexGrow: 0, marginHorizontal: -Spacing.space4 },
  content: { gap: Spacing.space2, paddingHorizontal: Spacing.space4 },
  pill: {
    minHeight: HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
    paddingHorizontal: 14,
    borderRadius: HEIGHT / 2,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  pillOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.primaryStrong },
  small: { minHeight: SMALL_HEIGHT, paddingHorizontal: Spacing.space3, borderRadius: SMALL_HEIGHT / 2 },
  smallOn: { borderColor: Colors.primaryStrong, backgroundColor: Colors.paleMint },
  smallOnText: { color: Colors.primaryStrong },
  label: { ...Typography.small.bold, color: Colors.cardTitle, writingDirection: 'rtl' },
  count: { ...Typography.tiny.bold, color: Colors.cardSecondary },
  on: { color: Colors.white },
})
