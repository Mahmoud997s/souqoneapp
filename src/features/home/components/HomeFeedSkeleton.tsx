import React from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { SMALL_CARD_IMAGE_ASPECT } from '../../../components/ui/ListingCardCompact'
import { SkeletonCard } from '../../../components/ui/SkeletonCard'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { FEED_GAP, FEED_SIDE_PADDING, LARGE_IMAGE_HEIGHT } from './rows/HomeFeedRows'

/**
 * First open (plan 6.3): the same shape as a real block, one large card and
 * two pairs, so nothing jumps when the cards arrive. After a long wait it
 * says the connection is slow instead of spinning in silence.
 */
export function HomeFeedSkeleton({ slow = false }: { slow?: boolean }) {
  const { width } = useWindowDimensions()
  // A small card's photo: half the row, at the small card's 4:3.
  const smallImageHeight = Math.round((width - FEED_SIDE_PADDING * 2 - FEED_GAP) / 2 / SMALL_CARD_IMAGE_ASPECT)
  return (
    <View testID="home-feed-skeleton" accessibilityLabel="جاري التحميل" accessible>
      {slow ? (
        <Text style={s.slow} testID="home-feed-slow" maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {HOME_FEED_TEXTS.slowNetwork}
        </Text>
      ) : null}
      <View style={s.row}>
        <SkeletonCard fullWidth imageHeight={LARGE_IMAGE_HEIGHT} />
      </View>
      {[0, 1].map((i) => (
        <View key={i} style={[s.row, s.pair]}>
          <View style={s.half}>
            <SkeletonCard fullWidth compactBody imageHeight={smallImageHeight} />
          </View>
          <View style={s.half}>
            <SkeletonCard fullWidth compactBody imageHeight={smallImageHeight} />
          </View>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { paddingHorizontal: FEED_SIDE_PADDING, paddingBottom: FEED_GAP },
  pair: { flexDirection: 'row', gap: FEED_GAP },
  half: { flex: 1 },
  slow: {
    textAlign: 'left',
    writingDirection: 'rtl',
    color: Colors.textMuted,
    fontSize: 13,
    fontFamily: 'Almarai_400Regular',
    paddingHorizontal: FEED_SIDE_PADDING,
    paddingBottom: FEED_GAP,
  },
})
