import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../../../constants/colors'
import type { ContractCard, IconName } from '../../model/detailPage.types'
import { monthsText } from '../../model/months'
import { BlockCard } from '../parts/BlockCard'
import { Chip } from '../parts/Chip'
import { detailText } from '../parts/detailTokens'
import { ContractRemaining, ContractTimeline } from './ContractIncome'
import { ContractLocked } from './ContractLocked'

function statsOf(contract: Extract<ContractCard, { isLocked: false }>) {
  const { monthlyIncome, annualYieldPercent, paybackMonths } = contract
  const stats: readonly (readonly [IconName, string, string | null])[] = [
    ['cash-outline', 'الدخل الشهري', monthlyIncome],
    ['trending-up-outline', 'عائد سنوي إجمالي', annualYieldPercent === null ? null : `${annualYieldPercent}%`],
    ['refresh-outline', 'استرداد السعر', paybackMonths === null ? null : monthsText(paybackMonths)],
  ]
  return stats.flatMap(([icon, label, value]) => (value ? [{ icon, label, value }] : []))
}

function Terms({ contract }: { contract: Extract<ContractCard, { isLocked: false }> }) {
  return (
    <>
      <ContractRemaining {...contract} />
      <ContractTimeline {...contract} />
      <View style={s.stats}>
        {statsOf(contract).map(({ icon, label, value }) => (
          <View key={label} style={s.stat} accessible accessibilityLabel={`${label}: ${value}`}>
            <Ionicons name={icon} size={16} color={Colors.primaryStrong} />
            <Text style={s.value}>{value}</Text>
            <Text style={s.label}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={s.note}>تقدير مبني على إجمالي دخل العقد المتبقي، ولا يشمل التكاليف التشغيلية.</Text>
    </>
  )
}

export function ContractBlock({ contract, route }: { contract: ContractCard; route: string }) {
  return (
    <BlockCard
      testID="detail-contract"
      title="عقد التشغيل"
      icon="document-text-outline"
      aside={<Chip label={contract.isLocked ? 'للأعضاء' : 'سارٍ'} isStrong={!contract.isLocked} />}
    >
      <Text style={detailText.muted}>{(contract.isLocked ? null : contract.client) ?? 'هذه الحافلة تعمل بعقد'}</Text>
      {contract.isLocked ? <ContractLocked route={route} /> : <Terms contract={contract} />}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  value: { ...detailText.title, textAlign: 'center' },
  label: { ...detailText.muted, textAlign: 'center' },
  note: { ...detailText.muted, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.cardDivider },
})
