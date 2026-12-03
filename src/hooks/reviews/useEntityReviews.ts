import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reviewsApi } from '../../api/reviews'
import { sellerReviewSummaryKey } from '../listing-detail/useSellerReviewSummary'
import { parseListEnvelope } from '../../utils/parseListEnvelope'
import { toastService } from '../../store/toastStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { isTermsNotAcceptedError } from '../../utils/termsAndContentErrors'
import { type ReviewItem } from '../../types/reviews.types'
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

  const query = useQuery<ReviewItem[]>({
    queryKey: ['reviews', entityId, resolvedType],
    queryFn: async () => {
      const res = await reviewsApi.getByEntity(entityId, resolvedType)
      const { items } = parseListEnvelope<ReviewItem>(res.data)
      return items
    },
    enabled: !!entityId,
  })

  const reviews = query.data
  const avgRating = reviews?.length
    ? reviews.reduce((sum: number, r: ReviewItem) => sum + (r.rating ?? 0), 0) / reviews.length
    : 0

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
    ...query,
    reviews,
    avgRating,
    submitReview: mutation.mutate,
    submitting: mutation.isPending,
  }
}
