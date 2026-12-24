import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import type { LabelValue } from '../../model/detailPage.types'
import { detailText } from './detailTokens'

/** What it costs by the hour, the day or the month, side by side. */
export function RateTiles({ rates }: { rates: readonly LabelValue[] }) {
  return (
    <View style={s.rates}>
      {rates.map(({ label, value }) => (
        <View key={label} style={s.rate} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={s.label}>{label}</Text>
          <Text style={s.amount} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  rates: { flexDirection: 'row', gap: 8 },
  rate: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardMintSurface,
  },
  label: { ...detailText.muted, textAlign: 'center' },
  amount: { ...Typography.lead.heavy, color: Colors.primaryStrong, textAlign: 'center' },
})
