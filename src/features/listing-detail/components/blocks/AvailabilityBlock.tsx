import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { OwnerStatusDot } from '../../../../components/cards/parts/OwnerStatusMark'
import { Colors } from '../../../../constants/colors'
import { operatorAvailabilityLabel } from '../../../../constants/operators'
import { DETAIL, detailText } from '../parts/detailTokens'

/** Whether the operator takes work now. */
export function AvailabilityBlock({ isAvailable }: { isAvailable: boolean }) {
  return (
    <View testID="detail-availability" style={s.card}>
      <OwnerStatusDot tone={isAvailable ? 'live' : 'neutral'} />
      <View style={s.words}>
        <Text style={detailText.strong}>{operatorAvailabilityLabel(isAvailable)}</Text>
        <Text style={detailText.muted}>{isAvailable ? 'يستقبل عروض العمل' : 'لا يستقبل عروض عمل جديدة'}</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: DETAIL.pageSide,
    paddingHorizontal: DETAIL.cardPadding,
    paddingVertical: DETAIL.inner,
    borderRadius: DETAIL.cardRadius,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    backgroundColor: Colors.white,
  },
  words: { flex: 1 },
})
