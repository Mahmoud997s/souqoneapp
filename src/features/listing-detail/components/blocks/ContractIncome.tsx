import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { Typography } from '../../../../constants/typography'
import type { ContractCard } from '../../model/detailPage.types'
import { monthsText } from '../../model/months'
import { detailText } from '../parts/detailTokens'

type Terms = Extract<ContractCard, { isLocked: false }>

/** The most pieces the length of a contract is drawn in. */
const MOST_SEGMENTS = 36

/** The income still to come, and how much of the asked price it makes up. */
export function ContractRemaining({ remainingIncome, recoveryPercent }: Terms) {
  if (remainingIncome === null) return null
  return (
    <View style={s.box}>
      <Text style={detailText.muted}>الدخل المتبقي في العقد</Text>
      <View style={s.between}>
        <Text style={s.amount} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {remainingIncome}
        </Text>
        {recoveryPercent !== null ? <Text style={detailText.muted}>{`${recoveryPercent}% من سعر الحافلة`}</Text> : null}
      </View>
      {recoveryPercent !== null ? (
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.min(100, recoveryPercent)}%` }]} />
        </View>
      ) : null}
    </View>
  )
}

/** How long is left, drawn as the months that passed and the months to come. */
export function ContractTimeline({ monthsLeft, durationMonths, endsOn }: Terms) {
  if (monthsLeft === null) return null
  const passed = durationMonths ? Math.max(0, durationMonths - monthsLeft) : 0
  const segments = durationMonths ? Math.min(durationMonths, MOST_SEGMENTS) : 0
  const passedSegments = durationMonths ? Math.round((passed / durationMonths) * segments) : 0
  return (
    <View style={s.timeline}>
      <View style={s.between}>
        <Text style={detailText.strong}>{monthsLeft > 0 ? `باقٍ ${monthsText(monthsLeft)}` : 'انتهت المدة'}</Text>
        {endsOn ? <Text style={detailText.muted}>{`ينتهي في ${endsOn}`}</Text> : null}
      </View>
      {segments > 0 ? (
        <View style={s.segments} accessible accessibilityLabel={`مضى ${passed} من ${durationMonths} شهراً`}>
          {Array.from({ length: segments }, (_, i) => (
            <View key={i} style={[s.segment, i < passedSegments && s.passed]} />
          ))}
        </View>
      ) : null}
      {durationMonths ? (
        <View style={s.between}>
          {passed > 0 ? (
            <View style={s.legend}>
              <View style={[s.key, s.passed]} />
              <Text style={detailText.muted}>{`مضى ${monthsText(passed)}`}</Text>
            </View>
          ) : null}
          <Text style={detailText.muted}>{`المدة الكاملة ${monthsText(durationMonths)}`}</Text>
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  box: {
    gap: 4,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardMintSurface,
  },
  between: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  amount: { ...detailText.title, ...Typography.headline.heavy, color: Colors.primaryStrong },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: Colors.homeEdge },
  fill: { height: '100%', borderRadius: 4, backgroundColor: Colors.primary },
  timeline: { gap: 6 },
  segments: { flexDirection: 'row', gap: 2 },
  segment: { flex: 1, height: 12, borderRadius: 3, backgroundColor: Colors.primaryStrong },
  passed: { backgroundColor: Colors.slateBorderStrong },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { width: 8, height: 8, borderRadius: 2 },
})
