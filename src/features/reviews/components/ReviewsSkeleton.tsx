import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SkeletonPulse } from '../../../components/ui/SkeletonPulse'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'

/** The summary and two reviews while they load. */
export function ReviewsSkeleton() {
  return (
    <SkeletonPulse>
      <View style={s.list} testID="reviews-loading" accessibilityRole="progressbar" accessibilityLabel="جارٍ تحميل التقييمات">
        <View style={s.summary} />
        <View style={s.review} />
        <View style={s.review} />
      </View>
    </SkeletonPulse>
  )
}

const block = { borderRadius: Radius.lg, backgroundColor: Colors.cardSoftSurface }

const s = StyleSheet.create({
  list: { gap: Spacing.space3 },
  summary: { ...block, height: 96 },
  review: { ...block, height: 112 },
})
