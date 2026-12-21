import { useState } from 'react'
import { View, StyleSheet, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FloatingGlassTopBar, getFloatingTopBarContentPaddingTop } from '../../src/components/navigation/FloatingGlassTopBar'
import { WizardStickyFooter } from '../../src/components/ui/WizardStickyFooter'
import { AppButton } from '../../src/components/ui/AppButton'
import { ReviewsSummaryCard, ReviewCard, ReviewWriteForm, ReviewsListState } from '../../src/components/reviews'
import { Colors } from '../../src/constants/colors'
import { ReviewsTokens, getReviewsBottomClearance } from '../../src/constants/reviewsTokens'
import { useAuthStore } from '../../src/store/authStore'
import { loginRoute } from '../../src/navigation/listingRoutes'
import { StaleDataBanner } from '../../src/components/listing-detail/StaleDataBanner'
import { ReportSheet } from '../../src/components/moderation'
import { useEntityReviews } from '../../src/hooks/reviews/useEntityReviews'
import { type ReviewItem } from '../../src/types/reviews.types'

export type { ReviewItem }

export default function ReviewsScreen() {
  const { entityId, type, revieweeId, write } = useLocalSearchParams<{
    entityId: string; type?: string; revieweeId?: string; write?: string
  }>()
  const resolvedType = type && type.trim().length > 0 ? type.trim() : 'USER'
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { user } = useAuthStore()
  const [isWriting, setIsWriting] = useState(write === 'true')
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [reportingReviewId, setReportingReviewId] = useState<string | null>(null)

  const topPadding = getFloatingTopBarContentPaddingTop(insets.top)
  const bottomClearance = getReviewsBottomClearance(insets.bottom)

  const {
    reviews,
    avgRating,
    isLoading,
    isError,
    error,
    isRefetchError,
    isRefetching,
    refetch,
    submitReview,
    submitting,
  } = useEntityReviews({
    entityId,
    resolvedType,
    revieweeId,
    onSubmitSuccess: () => {
      setIsWriting(false)
      setRating(0)
      setComment('')
      setSubmitError(null)
    },
    onSubmitError: (msg) => setSubmitError(msg),
  })

  const handleOpenWriteForm = () => {
    if (!user && resolvedType === 'USER') {
      router.push(loginRoute(`/reviews/${entityId}?type=${resolvedType}&write=true`))
      return
    }
    setSubmitError(null)
    setIsWriting(true)
  }

  const handlePressReport = (reviewId: string) => {
    if (!user) {
      router.push(loginRoute(`/reviews/${entityId}?type=${resolvedType}`))
      return
    }
    setReportingReviewId(reviewId)
  }

  const isSubmitDisabled = !rating || submitting

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FloatingGlassTopBar
        title="التقييمات والمراجعات"
        topInset={insets.top}
        onBack={() => router.back()}
        testID="reviews-top-bar"
      />

      {(isError || isRefetchError) && (reviews?.length ?? 0) > 0 && (
        <View style={{ paddingTop: topPadding }}>
          <StaleDataBanner onRetry={() => refetch()} isRefetching={isRefetching} />
        </View>
      )}

      {isLoading ? (
        <View style={[s.loaderWrap, { paddingTop: topPadding, paddingBottom: bottomClearance }]}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={reviews ?? []}
          keyExtractor={(item: ReviewItem) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            s.content,
            { paddingTop: topPadding, paddingBottom: bottomClearance },
          ]}
          ListHeaderComponent={
            reviews && reviews.length > 0 ? (
              <ReviewsSummaryCard averageRating={avgRating} reviewCount={reviews.length} />
            ) : undefined
          }
          ListEmptyComponent={
            <ReviewsListState isError={isError} error={error} onRetry={() => refetch()} />
          }
          renderItem={({ item }: { item: ReviewItem }) => {
            const reviewer = item.reviewer ?? item.user
            const isOwnReview = Boolean(user?.id && reviewer?.id && user.id === reviewer.id)
            return (
              <ReviewCard
                item={item}
                isOwnReview={isOwnReview}
                onPressReport={handlePressReport}
              />
            )
          }}
        />
      )}

      {isWriting ? (
        <ReviewWriteForm
          rating={rating}
          comment={comment}
          submitError={submitError}
          bottomClearance={bottomClearance}
          onRatingChange={(next) => {
            setRating(next)
            if (submitError) setSubmitError(null)
          }}
          onCommentChange={(txt) => {
            setComment(txt)
            if (submitError) setSubmitError(null)
          }}
          onClose={() => {
            setIsWriting(false)
            setSubmitError(null)
          }}
        />
      ) : null}

      <WizardStickyFooter paddingBottom={insets.bottom} testID="reviews-sticky-footer">
        {isWriting ? (
          <AppButton
            testID="submit-review-btn"
            title="إرسال التقييم"
            size="sm"
            variant="primary"
            disabled={isSubmitDisabled}
            loading={submitting}
            style={isSubmitDisabled ? s.submitDisabled : undefined}
            onPress={() => {
              setSubmitError(null)
              submitReview({ rating, comment })
            }}
          />
        ) : (
          <AppButton
            testID="open-write-review-btn"
            title="أضف تقييم"
            size="sm"
            variant="primary"
            icon="create-outline"
            onPress={handleOpenWriteForm}
          />
        )}
      </WizardStickyFooter>

      <ReportSheet
        visible={reportingReviewId !== null}
        targetType="REVIEW"
        targetId={reportingReviewId ?? ''}
        onClose={() => setReportingReviewId(null)}
      />
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: ReviewsTokens.pageBackground },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    flexGrow: 1,
    paddingHorizontal: ReviewsTokens.pagePadding,
    gap: ReviewsTokens.cardGap,
  },
  submitDisabled: { opacity: ReviewsTokens.disabledSubmitOpacity },
})
