import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SkeletonCard } from '../../../components/ui/SkeletonCard'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { LARGE_IMAGE_HEIGHT, SMALL_IMAGE_HEIGHT } from './rows/HomeFeedRows'

/**
 * First open (plan 6.3): the same shape as a real block, one large card and
 * two pairs, so nothing jumps when the cards arrive. After a long wait it
 * says the connection is slow instead of spinning in silence.
 */
export function HomeFeedSkeleton({ slow = false }: { slow?: boolean }) {
  return (
    <View testID="home-feed-skeleton" accessibilityLabel="جاري التحميل" accessible>
      {slow ? (
        <Text style={s.slow} testID="home-feed-slow">
          {HOME_FEED_TEXTS.slowNetwork}
        </Text>
      ) : null}
      <View style={s.row}>
        <SkeletonCard fullWidth imageHeight={LARGE_IMAGE_HEIGHT} />
      </View>
      {[0, 1].map((i) => (
        <View key={i} style={[s.row, s.pair]}>
          <View style={s.half}>
            <SkeletonCard fullWidth compactBody imageHeight={SMALL_IMAGE_HEIGHT} />
          </View>
          <View style={s.half}>
            <SkeletonCard fullWidth compactBody imageHeight={SMALL_IMAGE_HEIGHT} />
          </View>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { paddingHorizontal: Spacing.space4, paddingBottom: Spacing.space3 },
  pair: { flexDirection: 'row', gap: Spacing.space3 },
  half: { flex: 1 },
  slow: {
    textAlign: 'left',
    writingDirection: 'rtl',
    color: Colors.textMuted,
    fontSize: 13,
    fontFamily: 'Almarai_400Regular',
    paddingHorizontal: Spacing.space4,
    paddingBottom: Spacing.space3,
  },
})
