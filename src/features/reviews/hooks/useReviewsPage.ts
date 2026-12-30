import { useCallback, useState } from 'react'
import { useRouter } from 'expo-router'
import { useEntityReviews } from '../../../hooks/reviews/useEntityReviews'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'

const contacted = (who: string) => `التقييم متاح بعد التواصل مع ${who} عبر الرسائل.`

/** Said before the review is written, for the kinds the server takes only after a chat. */
const CONDITIONS: Record<string, string> = {
  USER: contacted('البائع'),
  OPERATOR_LISTING: contacted('المشغّل'),
  LISTING: contacted('صاحب الإعلان'),
  BUS_LISTING: contacted('صاحب الإعلان'),
  EQUIPMENT_LISTING: contacted('صاحب الإعلان'),
  SPARE_PART: contacted('صاحب الإعلان'),
  CAR_SERVICE: contacted('صاحب الإعلان'),
}

export interface ReviewsPageOptions {
  entityId: string
  type: string
  revieweeId?: string
  /** The page was opened to write a review. */
  startWriting: boolean
}

const EMPTY_DRAFT = { rating: 0, comment: '' }

/** The reviews of one entity, the review being written and the one being reported. */
export function useReviewsPage({ entityId, type, revieweeId, startWriting }: ReviewsPageOptions) {
  const router = useRouter()
  const viewerId = useAuthStore().user?.id
  const [wantsWrite, setWantsWrite] = useState(startWriting)
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [reportingId, setReportingId] = useState<string | null>(null)

  const list = useEntityReviews({
    entityId,
    resolvedType: type,
    revieweeId,
    onSubmitSuccess: () => {
      setWantsWrite(false)
      setDraft(EMPTY_DRAFT)
      setSubmitError(null)
    },
    onSubmitError: setSubmitError,
  })

  // Nobody reviews themselves: the server refuses it.
  const reviewee = type === 'USER' ? entityId : (revieweeId ?? list.reviews[0]?.revieweeId)
  const isOwn = Boolean(viewerId) && reviewee === viewerId
  const route = `/reviews/${entityId}?type=${type}`

  const write = () => {
    if (!viewerId) {
      router.push(loginRoute(`${route}&write=true`))
      return
    }
    setSubmitError(null)
    setWantsWrite(true)
  }

  const report = useCallback(
    (reviewId: string) => {
      if (!viewerId) router.push(loginRoute(route))
      else setReportingId(reviewId)
    },
    [route, router, viewerId],
  )

  return {
    list,
    viewerId,
    isOwn,
    write,
    report,
    reportingId,
    closeReport: () => setReportingId(null),
    sheet: {
      isOpen: wantsWrite && Boolean(viewerId) && !isOwn,
      condition: CONDITIONS[type],
      rating: draft.rating,
      comment: draft.comment,
      error: submitError,
      isSending: list.submitting,
      onRating: (rating: number) => {
        setDraft((now) => ({ ...now, rating }))
        setSubmitError(null)
      },
      onComment: (comment: string) => {
        setDraft((now) => ({ ...now, comment }))
        setSubmitError(null)
      },
      onSend: () => {
        setSubmitError(null)
        list.submitReview(draft)
      },
      onClose: () => {
        setWantsWrite(false)
        setSubmitError(null)
      },
    },
  }
}
