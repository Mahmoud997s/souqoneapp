import React, { useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ReportSheet } from '../../../components/moderation'
import { PageTitle } from '../../../components/navigation/PageTitle'
import { LoadFailure } from '../../../components/states/LoadFailure'
import { MoreAdsError, MoreAdsLoading } from '../../../components/states/MoreAds'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { StaleDataBanner } from '../../../components/ui/StaleDataBanner'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import type { ReviewItem } from '../../../types/reviews.types'
import { ReviewCard } from '../components/ReviewCard'
import { ReviewsSkeleton } from '../components/ReviewsSkeleton'
import { ReviewsSummaryCard } from '../components/ReviewsSummaryCard'
import { ReviewWriteSheet } from '../components/ReviewWriteSheet'
import { useReviewsPage, type ReviewsPageOptions } from '../hooks/useReviewsPage'

function Gap() {
  return <View style={s.gap} />
}

export function ReviewsPage(options: ReviewsPageOptions) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const page = useReviewsPage(options)
  const { list, viewerId, isOwn, report } = page
  const bottom = Math.max(insets.bottom, Spacing.space4)
  const canWrite = !isOwn && list.hasData

  const renderReview = useCallback(
    ({ item }: { item: ReviewItem }) => {
      const writer = item.reviewer ?? item.user
      return <ReviewCard item={item} isOwnReview={Boolean(viewerId) && writer?.id === viewerId} onReport={report} />
    },
    [report, viewerId],
  )

  const empty = list.isLoading ? (
    <ReviewsSkeleton />
  ) : list.isError ? (
    <LoadFailure testID="reviews-error-state" error={list.error} title="تعذر تحميل التقييمات" onRetry={() => void list.refetch()} />
  ) : (
    <StateBlock
      testID="reviews-empty-state"
      art="empty"
      title="لا توجد تقييمات بعد"
      text={isOwn ? 'ستظهر هنا تقييمات المتعاملين معك.' : 'كن أول من يضيف تقييماً.'}
    />
  )

  const footer = list.isLoadingMore ? (
    <MoreAdsLoading testID="reviews-more-loading" label="جارٍ تحميل التقييمات" />
  ) : list.isMoreFailed ? (
    <MoreAdsError
      testID="reviews-more-failed"
      notice={{ title: 'تعذر تحميل التقييمات', text: 'حاول مرة أخرى.' }}
      retryLabel="إعادة المحاولة"
      onRetry={list.retryMore}
    />
  ) : null

  return (
    <View style={s.root}>
      <View style={{ paddingTop: insets.top }}>
        <PageTitle title={isOwn ? 'تقييماتي' : 'التقييمات'} onBack={() => router.back()} backTestID="reviews-back" />
      </View>
      {list.isStale ? <StaleDataBanner onRetry={() => list.refetch()} isRefetching={list.isRefetching} /> : null}
      <FlashList
        testID="reviews-list"
        data={list.reviews}
        keyExtractor={(item) => item.id}
        renderItem={renderReview}
        ItemSeparatorComponent={Gap}
        ListHeaderComponent={
          list.reviews.length > 0 && list.summary ? (
            <View style={s.summary}>
              <ReviewsSummaryCard {...list.summary} />
            </View>
          ) : null
        }
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={list.loadMore}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: Spacing.space4, paddingTop: Spacing.space1, paddingBottom: bottom }}
      />
      {canWrite ? (
        <View style={[s.foot, { paddingBottom: bottom }]} testID="reviews-footer">
          <AppButton testID="open-write-review-btn" title="أضف تقييم" icon="create-outline" iconFirst onPress={page.write} />
        </View>
      ) : null}
      <ReviewWriteSheet {...page.sheet} />
      <ReportSheet
        visible={page.reportingId !== null}
        targetType="REVIEW"
        targetId={page.reportingId ?? ''}
        onClose={page.closeReport}
      />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.page },
  gap: { height: Spacing.space3 },
  summary: { paddingBottom: Spacing.space3 },
  foot: {
    paddingTop: Spacing.space3,
    paddingHorizontal: Spacing.space4,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.homeEdge,
  },
})
