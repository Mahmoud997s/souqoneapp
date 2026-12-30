import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { RowCardSkeleton } from '../../../components/cards/RowCardSkeleton'
import { ROW_CARD_GAP } from '../../../components/ui/HorizontalCardRow'
import { SkeletonPulse } from '../../../components/ui/SkeletonPulse'

/** As much of "الكل" as a screen holds, while it loads. */
const SECTIONS = [1, 2]

export function MyListingsRowsSkeleton() {
  return (
    <SkeletonPulse>
      {SECTIONS.map((section) => (
        <View key={section} style={s.section}>
          <View style={s.title} />
          <View style={s.row}>
            <RowCardSkeleton />
            <RowCardSkeleton />
          </View>
        </View>
      ))}
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  section: {
    marginBottom: Spacing.space5,
    paddingHorizontal: Spacing.space4,
    gap: Spacing.space3,
  },
  title: {
    width: 140,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.slateBorder,
  },
  row: {
    flexDirection: 'row',
    gap: ROW_CARD_GAP,
    overflow: 'hidden',
  },
})
