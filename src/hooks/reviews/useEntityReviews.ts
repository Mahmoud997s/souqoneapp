import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { reviewsApi } from '../../api/reviews'
import { sellerReviewSummaryKey } from './useSellerReviewSummary'
import { parseListEnvelope } from '../../utils/parseListEnvelope'
import { itemsOfPages } from '../../utils/pagedItems'
import { toastService } from '../../store/toastStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { isTermsNotAcceptedError } from '../../utils/termsAndContentErrors'
import { type ReviewItem, type ReviewsSummary } from '../../types/reviews.types'
import { extractReviewErrorMessage } from '../../utils/reviews/reviewHelpers'

export interface UseEntityReviewsOptions {
  entityId: string
  resolvedType: string
  revieweeId?: string
  onSubmitSuccess: () => void
  onSubmitError: (message: string) => void
}

export function useEntityReviews({
  entityId,
  resolvedType,
  revieweeId,
  onSubmitSuccess,
  onSubmitError,
}: UseEntityReviewsOptions) {
  const queryClient = useQueryClient()

  const query = useInfiniteQuery({
    queryKey: ['reviews', entityId, resolvedType],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const res = await reviewsApi.getByEntity(entityId, resolvedType, pageParam)
      const { items, hasNextPage } = parseListEnvelope<ReviewItem>(res.data)
      return { items, hasNextPage, page: pageParam, summary: (res.data as { summary?: ReviewsSummary }).summary }
    },
    getNextPageParam: (last) => (last.hasNextPage ? last.page + 1 : undefined),
    enabled: !!entityId,
  })

  const pages = query.data?.pages
  const reviews = useMemo(() => itemsOfPages(pages, (page) => page.items), [pages])
  const summary = pages?.[0]?.summary

  const isServerDerivedReviewee = resolvedType === 'OPERATOR_LISTING' || resolvedType === 'USER'

  const mutation = useMutation({
    mutationFn: ({ rating, comment }: { rating: number; comment: string }) =>
      reviewsApi.create({
        entityId,
        entityType: resolvedType,
        rating,
        comment: comment.trim() ? comment.trim() : undefined,
        ...(!isServerDerivedReviewee ? { revieweeId: revieweeId || entityId } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', entityId] })
      queryClient.invalidateQueries({ queryKey: ['reviews', entityId, resolvedType] })
      queryClient.invalidateQueries({ queryKey: sellerReviewSummaryKey(entityId) })
      queryClient.invalidateQueries({ queryKey: ['user', entityId] })
      queryClient.invalidateQueries({ queryKey: ['operator-detail', entityId] })
      queryClient.invalidateQueries({ queryKey: ['operator-item', entityId] })
      queryClient.invalidateQueries({ queryKey: ['equipment-item', entityId] })
      queryClient.invalidateQueries({ queryKey: ['service-item', entityId] })
      queryClient.invalidateQueries({ queryKey: ['bus-item', entityId] })
      queryClient.invalidateQueries({ queryKey: ['car-item', entityId] })
      onSubmitSuccess()
      toastService.show({ kind: 'success', title: 'تم إرسال تقييمك' })
    },
    onError: (err: unknown) => {
      const msg = extractReviewErrorMessage(err)
      onSubmitError(msg)
      if (isTermsNotAcceptedError(err)) {
        useTermsGateStore.getState().openFromActionError()
        return
      }
      toastService.show({ kind: 'error', title: msg })
    },
  })

  return {
    reviews,
    summary,
    hasData: Boolean(query.data),
    error: query.error,
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    /** A read of what is already shown failed; a failed next page is told apart. */
    isStale: query.isRefetchError && !query.isFetchNextPageError,
    isLoadingMore: query.isFetchingNextPage,
    isMoreFailed: query.isFetchNextPageError,
    refetch: () => query.refetch(),
    retryMore: () => void query.fetchNextPage(),
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage && !query.isError) void query.fetchNextPage()
    },
    submitReview: mutation.mutate,
    submitting: mutation.isPending,
  }
}
