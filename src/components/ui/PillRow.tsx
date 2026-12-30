import React from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

const HEIGHT = 32

interface Pill<K extends string> {
  key: K
  label: string
  /** How many stand behind it. */
  count?: number
}

interface PillRowProps<K extends string> {
  testID: string
  pills: readonly Pill<K>[]
  selected: K
  onSelect: (key: K) => void
}

/** The sections or filters of a list, in one line that swipes. Each pill's testID is the row's, then its key. */
export function PillRow<K extends string>({ testID, pills, selected, onSelect }: PillRowProps<K>) {
  return (
    <ScrollView
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={s.row}
      contentContainerStyle={s.content}
    >
      {pills.map(({ key, label, count }) => {
        const isOn = key === selected
        return (
          <Pressable
            key={key}
            testID={`${testID}-${key}`}
            style={[s.pill, isOn && s.pillOn]}
            onPress={() => onSelect(key)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={count === undefined ? label : `${label}، ${count}`}
            accessibilityState={{ selected: isOn }}
          >
            <Text style={[s.label, isOn && s.on]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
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
    </ScrollView>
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
  label: { ...Typography.small.bold, color: Colors.cardTitle, writingDirection: 'rtl' },
  count: { ...Typography.tiny.bold, color: Colors.cardSecondary },
  on: { color: Colors.white },
})
