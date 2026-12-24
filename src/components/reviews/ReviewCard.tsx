import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { RatingStars } from '../ui/RatingStars'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { ReviewsTokens } from '../../constants/reviewsTokens'
import { Typography } from '../../constants/typography'
import { type ReviewItem } from '../../types/reviews.types'
import { formatReviewTime } from '../../utils/reviews/reviewHelpers'

export interface ReviewCardProps {
  item: ReviewItem
  isOwnReview: boolean
  onPressReport?: (reviewId: string) => void
  testID?: string
}

export function ReviewCard({
  item,
  isOwnReview,
  onPressReport,
  testID,
}: ReviewCardProps) {
  const reviewer = item.reviewer ?? item.user
  const name = reviewer?.displayName ?? reviewer?.username ?? 'مستخدم'

  return (
    <View style={s.card} testID={testID ?? `review-card-${item.id}`}>
      <View style={s.header}>
        <View style={s.userInfo}>
          <View style={s.avatar}>
            <Text style={s.avatarInitial}>{name.charAt(0)}</Text>
          </View>
          <View style={s.meta}>
            <Text style={s.name}>{name}</Text>
            {item.createdAt ? <Text style={s.time}>{formatReviewTime(item.createdAt)}</Text> : null}
          </View>
        </View>
        <View style={s.headerEnd}>
          <RatingStars rating={item.rating ?? 0} size={ReviewsTokens.cardStarSize} />
          {!isOwnReview && onPressReport ? (
            <TouchableOpacity
              style={s.reportBtn}
              onPress={() => onPressReport(item.id)}
              accessibilityRole="button"
              accessibilityLabel="الإبلاغ عن التقييم"
              testID={`review-report-btn-${item.id}`}
            >
              <Ionicons name="flag-outline" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      {item.comment ? <Text style={s.comment}>{item.comment}</Text> : null}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: ReviewsTokens.cardBackground,
    borderRadius: ReviewsTokens.cardRadius,
    borderWidth: ReviewsTokens.cardBorderWidth,
    borderColor: ReviewsTokens.cardBorderColor,
    padding: ReviewsTokens.cardPadding,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flexDirection: 'row',
    gap: Spacing.space3,
    flex: 1,
    minWidth: 0,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: ReviewsTokens.avatarSize,
    height: ReviewsTokens.avatarSize,
    borderRadius: Radius.pill,
    backgroundColor: ReviewsTokens.avatarBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    ...Typography.title.bold,
    color: Colors.text,
  },
  name: {
    ...RTLText,
    ...Typography.body.bold,
    color: Colors.text,
    textAlign: 'left',
  },
  time: {
    ...RTLText,
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'left',
  },
  headerEnd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space1,
  },
  reportBtn: {
    minWidth: ReviewsTokens.touchTarget,
    minHeight: ReviewsTokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comment: {
    ...RTLText,
    marginTop: Spacing.space2 + 2,
    ...Typography.label.regular,
    color: Colors.text,
    textAlign: 'left',
  },
})
