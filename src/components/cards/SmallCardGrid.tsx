import React from 'react'
import { StyleSheet, View } from 'react-native'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { SkeletonPulse } from '../ui/SkeletonPulse'
import { CardLink } from './CardLink'
import { SMALL_CARD_GAP } from './smallCardLayout'
import { SmallCardSkeleton } from './SmallCardSkeleton'

const COLUMNS = 2

/** Cards two by two. An odd last card keeps half the width. */
export function SmallCardGrid({ items }: { items: readonly UnifiedCardItem[] }) {
  const rows = Array.from({ length: Math.ceil(items.length / COLUMNS) }, (_, row) =>
    items.slice(row * COLUMNS, (row + 1) * COLUMNS),
  )
  return (
    <View style={s.grid}>
      {rows.map(([first, second]) => (
        <View key={first.id} style={s.row}>
          <CardLink item={first} size="small" />
          {second ? <CardLink item={second} size="small" /> : <View style={s.empty} />}
        </View>
      ))}
    </View>
  )
}

/** Two rows of the grid while it loads. */
export function SmallCardGridSkeleton() {
  return (
    <SkeletonPulse>
      <View style={s.grid}>
        <View style={s.row}>
          <SmallCardSkeleton />
          <SmallCardSkeleton />
        </View>
        <View style={s.row}>
          <SmallCardSkeleton />
          <SmallCardSkeleton />
        </View>
      </View>
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  grid: {
    gap: SMALL_CARD_GAP,
  },
  row: {
    flexDirection: 'row',
    gap: SMALL_CARD_GAP,
  },
  empty: {
    flex: 1,
  },
})
