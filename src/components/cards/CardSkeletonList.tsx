import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SkeletonPulse } from '../ui/SkeletonPulse'
import { CardSkeleton } from './CardSkeleton'
import { LARGE_CARD_GAP } from './largeCardLayout'

/** One more than a screen holds. */
const CARDS = [1, 2, 3]

/** A list of large cards while it loads. */
export function CardSkeletonList() {
  return (
    <SkeletonPulse>
      <View style={s.list}>
        {CARDS.map((card) => (
          <CardSkeleton key={card} />
        ))}
      </View>
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  list: {
    gap: LARGE_CARD_GAP,
  },
})
