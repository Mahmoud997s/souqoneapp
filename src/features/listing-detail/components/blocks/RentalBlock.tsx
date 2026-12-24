import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CANCELLATION_POLICIES } from '../../../../constants/cars'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import type { LabelValue, Rental } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'
import { ValueRows } from '../parts/ValueRows'

/** What it costs by the day and by the month, side by side. */
function Rates({ rates }: { rates: readonly LabelValue[] }) {
  return (
    <View style={s.rates}>
      {rates.map(({ label, value }) => (
        <View key={label} style={s.rate} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={s.centred}>{label}</Text>
          <Text style={s.amount} maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
        </View>
      ))}
    </View>
  )
}

/** The three cancellation policies with the ad's one marked. */
function CancellationScale({ level }: { level: number }) {
  return (
    <View style={s.scale} testID="detail-cancellation">
      {CANCELLATION_POLICIES.map(({ value, label }, index) => (
        <View key={value} style={s.step}>
          <View style={[s.stepBar, index === level && s.stepBarOn]} />
          <Text style={index === level ? s.stepOn : s.stepOff}>{label}</Text>
        </View>
      ))}
    </View>
  )
}

export function RentalBlock({ rental }: { rental: Rental }) {
  const { rates, terms, badge, cancellation } = rental
  return (
    <BlockCard testID="detail-rental" title="تفاصيل الإيجار" aside={badge ? <Chip label={badge} isStrong /> : null}>
      {rates.length > 0 ? <Rates rates={rates} /> : null}
      {terms.length > 0 ? <ValueRows items={terms} /> : null}
      {cancellation !== null ? <CancellationScale level={cancellation} /> : null}
    </BlockCard>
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
  centred: { ...detailText.muted, textAlign: 'center' },
  amount: { ...Typography.lead.heavy, color: Colors.primaryStrong, textAlign: 'center' },
  scale: { flexDirection: 'row', gap: 6 },
  step: { flex: 1, gap: 4 },
  stepBar: { height: 6, borderRadius: 3, backgroundColor: Colors.homeEdge },
  stepBarOn: { backgroundColor: Colors.primary },
  stepOn: { ...detailText.link, textAlign: 'center' },
  stepOff: { ...detailText.muted, textAlign: 'center' },
})
