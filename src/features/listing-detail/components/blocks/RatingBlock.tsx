import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { RatingStars } from '../../../../components/ui/RatingStars'
import { Colors } from '../../../../constants/colors'
import { useRequireAuth } from '../../../../hooks/listing-detail/useRequireAuth'
import { useSellerReviewSummary } from '../../../../hooks/listing-detail/useSellerReviewSummary'
import { formatNumberWestern } from '../../../../utils/numberFormat'
import { toExpoHref } from '../../../../navigation/authRedirect'
import { BlockCard } from '../parts/BlockCard'
import { detailText } from '../parts/detailTokens'

export interface RatingBlockProps {
  sellerId: string
  /** False on the owner's own page: they read their rating there. */
  canRate: boolean
}

export function RatingBlock({ sellerId, canRate }: RatingBlockProps) {
  const router = useRouter()
  const { requireAuth } = useRequireAuth()
  const { averageRating, reviewCount } = useSellerReviewSummary(sellerId)
  const reviews = `/reviews/${sellerId}?type=USER`
  const hasReviews = reviewCount > 0 && averageRating !== null
  if (!hasReviews && !canRate) return null

  const write = () => {
    const target = `${reviews}&write=true`
    requireAuth(target, () => router.push(toExpoHref(target)))
  }

  const badge = hasReviews ? (
    <Pressable
      testID="btn-rating-summary"
      style={s.summary}
      onPress={() => router.push(toExpoHref(reviews))}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={`التقييم ${averageRating.toFixed(1)} من 5، ${formatNumberWestern(reviewCount)} تقييم`}
    >
      <Ionicons name="star" size={14} color={Colors.amberGold} />
      <Text style={detailText.strong}>{averageRating.toFixed(1)}</Text>
      <Text style={detailText.muted}>({formatNumberWestern(reviewCount)} تقييم)</Text>
    </Pressable>
  ) : null

  return (
    <BlockCard testID="detail-rating" title="تقييم البائع" aside={badge}>
      {canRate ? (
        <Pressable
          testID="btn-rate-seller"
          style={({ pressed }) => [s.rate, pressed && s.pressed]}
          onPress={write}
          accessibilityRole="button"
          accessibilityLabel="تقييم البائع"
        >
          <Text style={detailText.muted}>تعاملت مع البائع من قبل؟ شارك تقييمك</Text>
          <RatingStars rating={0} size={28} />
        </Pressable>
      ) : null}
    </BlockCard>
  )
}

const s = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.cardNoteSurface,
  },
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
