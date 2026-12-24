import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { LabelValue } from '../../model/detailPage.types'
import { detailText } from './detailTokens'

export interface ValueGridProps {
  items: readonly LabelValue[]
  /** The values stand out: prices. */
  isStrong?: boolean
}

/** Named values two to a row, each in its own soft box. */
export function ValueGrid({ items, isStrong = false }: ValueGridProps) {
  return (
    <View style={s.grid}>
      {items.map(({ label, value }) => (
        <View key={label} style={s.box} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {label}
          </Text>
          <Text style={isStrong ? s.price : detailText.strong} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  price: { ...detailText.title, color: Colors.primaryStrong },
})
