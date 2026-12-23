import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View, type ViewProps } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, { type AnimatedProps } from 'react-native-reanimated'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { useSimilarCards, type SimilarSection } from '../../hooks/listing-detail/useSimilarCards'
import { SmallCardGrid, SmallCardGridSkeleton } from '../cards/SmallCardGrid'

interface SimilarListingsProps extends Pick<AnimatedProps<ViewProps>, 'entering'> {
  section: SimilarSection
  /** The ad on the page. */
  id: string
}

/**
 * The ads like the one on the page, two by two. It reads its own data, so the page is not drawn
 * again when they arrive, and takes no room on a page with none.
 */
export function SimilarListings({ section, id, entering }: SimilarListingsProps) {
  const { data: items, isError, refetch } = useSimilarCards(section, id)
  if (items?.length === 0) return null

  return (
    <Animated.View entering={entering} style={s.section} testID="similar-listings">
      <Text style={s.title}>إعلانات مشابهة</Text>
      {items ? <SmallCardGrid items={items} /> : isError ? <SimilarError onRetry={refetch} /> : <SmallCardGridSkeleton />}
    </Animated.View>
  )
}

function SimilarError({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={s.error}>
      <Ionicons name="alert-circle-outline" size={24} color={Colors.error} />
      <Text style={s.errorText}>تعذر تحميل الإعلانات المشابهة</Text>
      <TouchableOpacity
        testID="btn-similar-retry"
        accessibilityRole="button"
        style={s.retry}
        onPress={onRetry}
        activeOpacity={0.7}
      >
        <Text style={s.retryText}>إعادة المحاولة</Text>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  section: {
    marginHorizontal: Spacing.space4,
    marginVertical: Spacing.space2,
  },
  title: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 16,
    lineHeight: lineHeightFor(16),
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginBottom: Spacing.space3,
  },
  error: {
    backgroundColor: Colors.white,
    padding: Spacing.space4,
    borderRadius: Radius.lg,
    alignItems: 'center',
    gap: Spacing.space2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorText: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.error,
  },
  retry: {
    paddingHorizontal: Spacing.space4,
    paddingVertical: Spacing.space2,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.paleMint,
    borderRadius: Radius.md,
    marginTop: Spacing.space1,
    borderWidth: 1,
    borderColor: Colors.primaryHex30,
  },
  retryText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.primary,
  },
})
