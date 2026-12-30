import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { RatingStars } from '../../../components/ui/RatingStars'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import type { ReviewItem } from '../../../types/reviews.types'
import { cardTimeAgo } from '../../../utils/timeAgo'

interface ReviewCardProps {
  item: ReviewItem
  isOwnReview: boolean
  onReport: (reviewId: string) => void
}

/** One review: who wrote it, their stars and words, and the answer to it. */
export const ReviewCard = React.memo(function ReviewCard({ item, isOwnReview, onReport }: ReviewCardProps) {
  const reviewer = item.reviewer ?? item.user
  const name = reviewer?.displayName ?? reviewer?.username ?? 'مستخدم'

  return (
    <View style={s.card} testID={`review-card-${item.id}`}>
      <View style={s.head}>
        <View style={s.avatar}>
          <Text style={s.letter}>{name.charAt(0)}</Text>
        </View>
        <View style={s.who}>
          <Text style={s.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={s.line}>
            <RatingStars rating={item.rating ?? 0} size={12} />
            {item.createdAt ? <Text style={s.time}>{cardTimeAgo(item.createdAt)}</Text> : null}
          </View>
        </View>
        {isOwnReview ? null : (
          <Pressable
            style={s.report}
            onPress={() => onReport(item.id)}
            accessibilityRole="button"
            accessibilityLabel="الإبلاغ عن التقييم"
            testID={`review-report-btn-${item.id}`}
          >
            <Ionicons name="flag-outline" size={16} color={Colors.cardSecondary} />
          </Pressable>
        )}
      </View>
      {item.comment ? <Text style={s.words}>{item.comment}</Text> : null}
      {item.reply ? (
        <View style={s.reply} testID={`review-reply-${item.id}`}>
          <Text style={s.replyTitle}>رد صاحب الحساب</Text>
          <Text style={s.words}>{item.reply.body}</Text>
        </View>
      ) : null}
    </View>
  )
})

const s = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
    borderRadius: Radius.lg,
    padding: Spacing.space4,
    gap: Spacing.space3,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.cardMintSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { ...Typography.body.heavy, color: Colors.primaryStrong },
  who: { flex: 1, alignItems: 'flex-start' },
  name: { ...Typography.body.bold, color: Colors.cardTitle, textAlign: 'left', writingDirection: 'rtl' },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space1 },
  time: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  report: { width: Spacing.touch, height: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  words: { ...Typography.label.regular, color: Colors.cardBody, textAlign: 'left', writingDirection: 'rtl' },
  reply: {
    gap: Spacing.space1,
    padding: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.cardDivider,
    backgroundColor: Colors.cardSoftSurface,
  },
  replyTitle: { ...Typography.small.bold, color: Colors.primaryStrong, textAlign: 'left', writingDirection: 'rtl' },
})
