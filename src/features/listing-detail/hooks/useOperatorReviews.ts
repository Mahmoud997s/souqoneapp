import { useQuery } from '@tanstack/react-query'
import { reviewsApi } from '../../../api/reviews'
import { operatorQueryKeys } from '../../../utils/query-keys/operatorQueryKeys'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'

export interface OperatorReviewItem {
  id: string
  rating: number
  comment?: string | null
  reviewerId: string
  reviewer?: {
    id: string
    username: string
    displayName?: string | null
    avatarUrl?: string | null
    isVerified?: boolean
  } | null
  createdAt: string
}

/**
 * The reviews written about an operator. A failed read leaves the page as it is and says so
 * on its own card.
 */
export function useOperatorReviews(operatorId: string) {
  const query = useQuery({
    queryKey: operatorQueryKeys.reviews(operatorId),
    queryFn: async (): Promise<OperatorReviewItem[]> => {
      const res = await reviewsApi.getByEntity(operatorId, 'OPERATOR_LISTING')
      return parseListEnvelope<OperatorReviewItem>(res.data).items
    },
    staleTime: 2 * 60 * 1000,
  })
  return { reviews: query.data ?? [], isError: query.isError, refetch: query.refetch }
}
