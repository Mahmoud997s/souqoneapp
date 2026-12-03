import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { RatingStars } from '../ui/RatingStars'
import { AppInput } from '../ui/AppInput'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { lineHeightFor } from '../../constants/typography'
import { ReviewsTokens } from '../../constants/reviewsTokens'

export interface ReviewWriteFormProps {
  rating: number
  comment: string
  submitError: string | null
  bottomClearance: number
  onRatingChange: (next: number) => void
  onCommentChange: (next: string) => void
  onClose: () => void
  testID?: string
}

export function ReviewWriteForm({
  rating,
  comment,
  submitError,
  bottomClearance,
  onRatingChange,
  onCommentChange,
  onClose,
  testID = 'review-write-form',
}: ReviewWriteFormProps) {
  return (
    <View style={[s.container, { paddingBottom: bottomClearance }]} testID={testID}>
      <View style={s.header}>
        <Text style={s.title}>تقييمك</Text>
        <TouchableOpacity
          style={s.closeBtn}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="إغلاق نافذة التقييم"
          testID="close-write-review-btn"
        >
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <RatingStars
        rating={rating}
        size={ReviewsTokens.inputStarSize}
        onChange={onRatingChange}
        starButtonTestIDPrefix="review-star-btn"
        style={s.starsInput}
      />

      <AppInput
        testID="review-comment-input"
        label="تعليقك (اختياري)"
        labelStyle="notched"
        labelBackground={Colors.white}
        placeholder="اكتب تعليقك هنا..."
        value={comment}
        onChangeText={onCommentChange}
        multiline
        textAlign="right"
        containerStyle={s.commentContainer}
      />

      {submitError ? (
        <View style={s.errorRow}>
          <Ionicons
            name="alert-circle-outline"
            size={ReviewsTokens.errorIconSize}
            color={Colors.error}
            style={s.errorIcon}
          />
          <Text style={s.submitErrorText} testID="review-submit-error" accessibilityRole="alert">
            {submitError}
          </Text>
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    backgroundColor: ReviewsTokens.cardBackground,
    borderTopWidth: ReviewsTokens.cardBorderWidth,
    borderTopColor: ReviewsTokens.cardBorderColor,
    paddingHorizontal: ReviewsTokens.cardPadding,
    paddingTop: ReviewsTokens.cardPadding,
    gap: ReviewsTokens.cardGap,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 16,
    lineHeight: lineHeightFor(16),
    color: Colors.text,
    textAlign: 'left',
  },
  closeBtn: {
    minWidth: ReviewsTokens.touchTarget,
    minHeight: ReviewsTokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starsInput: {
    paddingVertical: Spacing.space1,
  },
  commentContainer: {
    marginTop: Spacing.space1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space1 + 2,
  },
  errorIcon: {
    marginTop: 2,
  },
  submitErrorText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: lineHeightFor(12.5),
    color: Colors.error,
    textAlign: 'left',
  },
})
