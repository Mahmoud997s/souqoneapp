import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { EmptyState } from '../ui/EmptyState'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { RTLText } from '../../constants/rtl'
import { Typography } from '../../constants/typography'
import { getListErrorProps } from '../../utils/getListErrorProps'

export interface ReviewsListStateProps {
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function ReviewsListState({ isError, error, onRetry }: ReviewsListStateProps) {
  if (isError) {
    return (
      <View style={s.centered}>
        <EmptyState
          testID="reviews-error-state"
          {...getListErrorProps(error, 'تعذر تحميل التقييمات')}
          actionLabel="إعادة المحاولة"
          onAction={onRetry}
        />
      </View>
    )
  }

  return (
    <View style={s.centered} testID="reviews-empty-state">
      <Ionicons name="star-outline" size={56} color={Colors.border} />
      <Text style={s.emptyTitle}>لا توجد تقييمات بعد</Text>
      <Text style={s.emptySub}>كن أول من يضيف تقييماً</Text>
    </View>
  )
}

const s = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space3,
    paddingHorizontal: Spacing.space4,
  },
  emptyTitle: {
    ...RTLText,
    ...Typography.heading.bold,
    color: Colors.text,
    textAlign: 'center',
  },
  emptySub: {
    ...RTLText,
    ...Typography.body.regular,
    color: Colors.textMuted,
    textAlign: 'center',
  },
})
