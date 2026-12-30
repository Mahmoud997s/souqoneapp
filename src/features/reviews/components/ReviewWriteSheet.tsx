import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { RatingStars } from '../../../components/ui/RatingStars'
import { SheetFrame } from '../../../components/ui/SheetFrame'
import { Colors } from '../../../constants/colors'
import { ReviewsTokens } from '../../../constants/reviewsTokens'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

/** The server's limit on a review's words. */
const REVIEW_COMMENT_MAX = 500

interface ReviewWriteSheetProps {
  isOpen: boolean
  /** What must have happened before a review is taken, said before anything is written. */
  condition?: string
  rating: number
  comment: string
  error: string | null
  isSending: boolean
  onRating: (next: number) => void
  onComment: (next: string) => void
  onSend: () => void
  onClose: () => void
}

export function ReviewWriteSheet({
  isOpen,
  condition,
  rating,
  comment,
  error,
  isSending,
  onRating,
  onComment,
  onSend,
  onClose,
}: ReviewWriteSheetProps) {
  const isOff = !rating || isSending
  return (
    <SheetFrame
      testID="review-write"
      isOpen={isOpen}
      title="تقييمك"
      closeLabel="إغلاق نافذة التقييم"
      onClose={onClose}
      hasField
      isInPage
      footer={
        <AppButton
          testID="submit-review-btn"
          title="إرسال التقييم"
          disabled={isOff}
          loading={isSending}
          style={isOff ? s.off : undefined}
          onPress={onSend}
        />
      }
    >
      <View style={s.body}>
        {condition ? (
          <Text style={s.condition} testID="review-condition">
            {condition}
          </Text>
        ) : null}
        <RatingStars rating={rating} size={ReviewsTokens.inputStarSize} onChange={onRating} starButtonTestIDPrefix="review-star-btn" />
        <AppInput
          testID="review-comment-input"
          label="تعليقك"
          labelNote="اختياري"
          placeholder="اكتب تعليقك هنا..."
          value={comment}
          onChangeText={onComment}
          maxLength={REVIEW_COMMENT_MAX}
          multiline
          textAlign="right"
        />
        {error ? (
          <Text style={s.error} testID="review-submit-error" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>
    </SheetFrame>
  )
}

const s = StyleSheet.create({
  body: { gap: Spacing.space3, paddingBottom: Spacing.space3 },
  condition: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  error: { ...Typography.label.bold, color: Colors.error, textAlign: 'left', writingDirection: 'rtl' },
  off: { opacity: ReviewsTokens.disabledSubmitOpacity },
})
