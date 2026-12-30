import React from 'react'
import { StyleSheet, View } from 'react-native'
import { SkeletonPulse } from '../../../components/ui/SkeletonPulse'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { cardFrame, tileFrame } from './cardFrame'

/** As many cards as a screen holds. */
const CARDS = [1, 2, 3, 4, 5]

export function NotificationsSkeleton() {
  return (
    <SkeletonPulse>
      <View style={s.list}>
        {CARDS.map((card) => (
          <View key={card} style={s.card} testID="notification-skeleton">
            <View style={s.tile} />
            <View style={s.words}>
              <View style={s.title} />
              <View style={s.body} />
            </View>
          </View>
        ))}
      </View>
    </SkeletonPulse>
  )
}

const s = StyleSheet.create({
  list: { gap: Spacing.space2 },
  card: cardFrame,
  tile: { ...tileFrame, backgroundColor: Colors.slateBorder },
  words: { flex: 1, gap: Spacing.space2 },
  title: { width: '45%', height: 12, borderRadius: 6, backgroundColor: Colors.slateBorder },
  body: { width: '80%', height: 10, borderRadius: 5, backgroundColor: Colors.slateBorder },
})
