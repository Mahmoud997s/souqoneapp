import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { LabelValue } from '../../model/detailPage.types'
import { detailText } from './detailTokens'

/** Named values one under the other: the name on one side, the value on the other. */
export function ValueRows({ items }: { items: readonly LabelValue[] }) {
  return (
    <View>
      {items.map(({ label, value }, index) => (
        <View key={label} style={[s.row, index > 0 && s.divided]} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {label}
          </Text>
          <Text style={s.value} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  divided: { borderTopWidth: 1, borderTopColor: Colors.cardDivider },
  value: { flexShrink: 1, ...detailText.strong },
})
