import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { RatingStars } from '../../../../components/ui/RatingStars'
import { Colors } from '../../../../constants/colors'
import { useOperatorReviews, type OperatorReviewItem } from '../../hooks/useOperatorReviews'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { formatRelativeTimeAr } from '../../../../utils/listing-detail/formatters'
import type { Rating } from '../../model/detailPage.types'
import { BlockCard } from '../parts/BlockCard'
import { RatingBadge } from '../parts/RatingBadge'
import { TextButton } from '../parts/TextButton'
import { detailText } from '../parts/detailTokens'
import { reviewsRouteOf } from '../../model/reviewsRoute'

const SHOWN = 3

function Review({ review }: { review: OperatorReviewItem }) {
  const name = review.reviewer?.displayName?.trim() || review.reviewer?.username || 'مستخدم'
  return (
    <View style={s.review}>
      <View style={s.head}>
        <Text style={detailText.strong}>{name}</Text>
        <Text style={detailText.muted}>{formatRelativeTimeAr(review.createdAt)}</Text>
      </View>
      <RatingStars rating={review.rating} size={14} />
      {review.comment?.trim() ? <Text style={detailText.body}>{review.comment.trim()}</Text> : null}
    </View>
  )
}

/** What was written about the operator's work. It reads its own data, and takes no room before there is any. */
export function ReviewsBlock({ operatorId, rating }: { operatorId: string; rating: Rating | null }) {
  const router = useRouter()
  const { reviews, isError, refetch } = useOperatorReviews(operatorId)
  if (isError) {
    return (
      <BlockCard testID="detail-reviews-error" title="التقييمات">
        <Text style={detailText.muted}>تعذر تحميل التقييمات</Text>
        <TextButton testID="btn-reviews-retry" label="إعادة المحاولة" icon="refresh" onPress={() => void refetch()} />
      </BlockCard>
    )
  }
  if (reviews.length === 0) return null
  const all = reviewsRouteOf(operatorId, 'OPERATOR_LISTING')
  return (
    <BlockCard
      testID="detail-reviews"
      title="التقييمات"
      aside={rating ? <RatingBadge rating={rating.average} count={rating.count} /> : null}
    >
      {reviews.slice(0, SHOWN).map((review) => (
        <Review key={review.id} review={review} />
      ))}
      <TextButton testID="btn-reviews-all" label="عرض كل التقييمات" icon="chevron-back" onPress={() => router.push(toExpoHref(all))} />
    </BlockCard>
  )
}

const s = StyleSheet.create({
  review: { gap: 4, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: Colors.cardDivider },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
})
