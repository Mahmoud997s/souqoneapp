import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CANCELLATION_POLICIES } from '../../../../constants/cars'
import { Colors } from '../../../../constants/colors'
import type { Rental } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'
import { RateTiles } from '../parts/RateTiles'
import { ValueRows } from '../parts/ValueRows'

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
      {rates.length > 0 ? <RateTiles rates={rates} /> : null}
      {terms.length > 0 ? <ValueRows items={terms} /> : null}
      {cancellation !== null ? <CancellationScale level={cancellation} /> : null}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  scale: { flexDirection: 'row', gap: 6 },
  step: { flex: 1, gap: 4 },
  stepBar: { height: 6, borderRadius: 3, backgroundColor: Colors.homeEdge },
  stepBarOn: { backgroundColor: Colors.primary },
  stepOn: { ...detailText.link, textAlign: 'center' },
  stepOff: { ...detailText.muted, textAlign: 'center' },
})
