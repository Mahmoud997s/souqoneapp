import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { BROWSE_TEXTS as T } from '../../browseTexts'
import { BROWSE } from '../../browseTokens'
import { rowStyles } from './rowStyles'

interface PickRowProps {
  testID: string
  name: string
  /** What is chosen, or empty. */
  value: string
  /** Said in the value's place while there is nothing to choose from yet. */
  waits: string | null
  onPress: () => void
}

/** A filter with many answers: it opens their list. */
export function PickRow({ testID, name, value, waits, onPress }: PickRowProps) {
  const words = value || waits || T.all
  const color = value ? Colors.primaryStrong : Colors.cardSecondary
  return (
    <Pressable
      testID={testID}
      style={[s.row, waits !== null && s.waiting]}
      onPress={onPress}
      disabled={waits !== null}
      accessibilityRole="button"
      accessibilityLabel={`${name}، ${words}`}
      accessibilityState={{ disabled: waits !== null }}
    >
      <Text style={rowStyles.name} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {name}
      </Text>
      <View style={s.end}>
        <Text style={[rowStyles.value, value !== '' && rowStyles.valueOn]} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {words}
        </Text>
        <Ionicons name="chevron-back" size={16} color={color} />
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: {
    minHeight: BROWSE.sheet.row,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.cardDivider,
  },
  waiting: { opacity: 0.45 },
  end: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
})
