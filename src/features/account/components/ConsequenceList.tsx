import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { Consequence } from '../model/deletion'

/** What deleting does, one thing on each line. */
export function ConsequenceList({ testID, items }: { testID: string; items: readonly Consequence[] }) {
  return (
    <View testID={testID}>
      {items.map((item) => (
        <View key={item.text} style={s.row}>
          <Ionicons name={item.icon} size={18} color={Colors.slateBody} />
          <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {item.text}
          </Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.slateSoftBorder,
  },
  text: {
    flex: 1,
    ...Typography.small.regular,
    color: Colors.slateBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
