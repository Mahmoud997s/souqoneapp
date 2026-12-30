import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { RatingStars } from '../../../components/ui/RatingStars'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { ReviewsSummary } from '../../../types/reviews.types'
import { countAr } from '../../../utils/countAr'
import { COUNT_WORDS } from '../../../utils/countWords'

/** The average of all the reviews, and how many they are. */
export function ReviewsSummaryCard({ averageRating, reviewCount }: ReviewsSummary) {
  return (
    <View style={s.card} testID="reviews-summary-card">
      <Text style={s.score}>{averageRating.toFixed(1)}</Text>
      <View style={s.side}>
        <RatingStars rating={averageRating} size={18} />
        <Text style={s.count}>{countAr(reviewCount, COUNT_WORDS.review)}</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space4,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    borderRadius: Radius.lg,
    padding: Spacing.space4,
  },
  score: { ...Typography.display.heavy, color: Colors.primaryStrong },
  side: { alignItems: 'flex-start' },
  count: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
})
