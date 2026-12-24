import { View, Text, StyleSheet } from 'react-native'
import { RatingStars } from '../ui/RatingStars'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { Typography } from '../../constants/typography'
import { ReviewsTokens } from '../../constants/reviewsTokens'

export interface ReviewsSummaryCardProps {
  averageRating: number
  reviewCount: number
  testID?: string
}

export function ReviewsSummaryCard({
  averageRating,
  reviewCount,
  testID = 'reviews-summary-card',
}: ReviewsSummaryCardProps) {
  return (
    <View style={s.card} testID={testID}>
      <View style={s.scoreColumn}>
        <View style={s.scoreRow}>
          <Text style={s.score}>{averageRating.toFixed(1)}</Text>
          <Text style={s.outOf}>/ 5</Text>
        </View>
        <RatingStars rating={averageRating} size={ReviewsTokens.summaryStarSize} />
      </View>
      <View style={s.countColumn}>
        <Text style={s.count}>{reviewCount}</Text>
        <Text style={s.countLabel}>تقييم معتمد</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: ReviewsTokens.cardBackground,
    borderRadius: ReviewsTokens.cardRadius,
    borderWidth: ReviewsTokens.cardBorderWidth,
    borderColor: ReviewsTokens.cardBorderColor,
    padding: ReviewsTokens.cardPadding,
  },
  scoreColumn: {
    flex: 1,
    borderLeftWidth: 1,
    borderLeftColor: ReviewsTokens.cardBorderColor,
    alignItems: 'flex-start',
    gap: Spacing.space1,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.space1,
  },
  score: {
    ...RTLText,
    ...Typography.display.heavy,
    color: Colors.primary,
    textAlign: 'left',
  },
  outOf: {
    ...RTLText,
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'left',
  },
  countColumn: {
    paddingStart: Spacing.space5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  count: {
    ...RTLText,
    ...Typography.heading.bold,
    color: Colors.text,
    textAlign: 'center',
  },
  countLabel: {
    ...RTLText,
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'center',
  },
})
