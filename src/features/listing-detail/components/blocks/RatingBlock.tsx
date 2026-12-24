import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { RatingStars } from '../../../../components/ui/RatingStars'
import { Colors } from '../../../../constants/colors'
import { useRequireAuth } from '../../../../hooks/listing-detail/useRequireAuth'
import { useSellerReviewSummary } from '../../../../hooks/listing-detail/useSellerReviewSummary'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { BlockCard } from '../parts/BlockCard'
import { RatingBadge } from '../parts/RatingBadge'
import { detailText } from '../parts/detailTokens'

export interface RatingBlockProps {
  /** The account whose rating is summed up. */
  sellerId: string
  /** False on the owner's own page: they read their rating there. */
  canRate: boolean
  /** What the rated one is called: the seller, or the operator. */
  who: string
  /** Where the reviews of this rating are read and written. */
  reviewsRoute: string
}

export function RatingBlock({ sellerId, canRate, who, reviewsRoute }: RatingBlockProps) {
  const router = useRouter()
  const { requireAuth } = useRequireAuth()
  const { averageRating, reviewCount } = useSellerReviewSummary(sellerId)
  const hasReviews = reviewCount > 0 && averageRating !== null
  if (!hasReviews && !canRate) return null

  const write = () => {
    const target = `${reviewsRoute}&write=true`
    requireAuth(target, () => router.push(toExpoHref(target)))
  }

  const badge = hasReviews ? (
    <RatingBadge rating={averageRating} count={reviewCount} onPress={() => router.push(toExpoHref(reviewsRoute))} />
  ) : null

  return (
    <BlockCard testID="detail-rating" title={`تقييم ${who}`} aside={badge}>
      {canRate ? (
        <Pressable
          testID="btn-rate-seller"
          style={({ pressed }) => [s.rate, pressed && s.pressed]}
          onPress={write}
          accessibilityRole="button"
          accessibilityLabel={`تقييم ${who}`}
        >
          <Text style={detailText.muted}>{`تعاملت مع ${who} من قبل؟ شارك تقييمك`}</Text>
          <RatingStars rating={0} size={28} />
        </Pressable>
      ) : null}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  rate: {
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  pressed: { opacity: 0.8 },
})
