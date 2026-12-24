import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import type { Fact } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

/** The few things read first, side by side. */
export function FactsBlock({ facts }: { facts: readonly Fact[] }) {
  return (
    <BlockCard testID="detail-facts">
      <View style={s.row}>
        {facts.map(({ icon, label, value }, index) => (
          <View key={label} style={[s.fact, index > 0 && s.divided]} accessible accessibilityLabel={`${label}: ${value}`}>
            <Ionicons name={icon} size={18} color={Colors.primaryStrong} />
            <Text style={detailText.muted} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1}>
              {label}
            </Text>
            <Text style={s.value} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={2}>
              {value}
            </Text>
          </View>
        ))}
      </View>
    </BlockCard>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row' },
  fact: { flex: 1, alignItems: 'center', paddingHorizontal: 4, gap: 2 },
  divided: { borderStartWidth: 1, borderStartColor: Colors.cardDivider },
  value: { ...detailText.strong, textAlign: 'center' },
})
