import { getPublishRateLimitErrorMessage } from '../publishRateLimitError'
import { getMutationErrorMessage } from '../listing-detail/getDetailErrorKind'
import { isUserBlockedError, USER_BLOCKED_MESSAGE_AR } from '../moderationErrors'
import {
  CONTENT_BLOCKED_FIELD_MESSAGE_AR,
  TERMS_NOT_ACCEPTED_MESSAGE_AR,
  isContentBlockedError,
  isTermsNotAcceptedError,
} from '../termsAndContentErrors'

export function formatReviewTime(iso: string): string {
  const d = new Date(iso)
  const diff = Date.now() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'اليوم'
  if (days === 1) return 'أمس'
  if (days < 7) return `منذ ${days} أيام`
  if (days < 30) return `منذ ${Math.floor(days / 7)} أسابيع`
  return `منذ ${Math.floor(days / 30)} أشهر`
}

export function extractReviewErrorMessage(err: unknown): string {
  if (isTermsNotAcceptedError(err)) {
    return TERMS_NOT_ACCEPTED_MESSAGE_AR
  }
  if (isContentBlockedError(err)) {
    return CONTENT_BLOCKED_FIELD_MESSAGE_AR
  }
  if (isUserBlockedError(err)) {
    return USER_BLOCKED_MESSAGE_AR
  }
  const response = (err as { response?: { status?: number; data?: { message?: unknown } } })?.response
  if (response?.status === 429) {
    return getPublishRateLimitErrorMessage(err)
  }
  if (response?.status !== undefined && response.status >= 400 && response.status < 500) {
    const rawMessage = response.data?.message
    if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
      return rawMessage.trim()
    }
    if (Array.isArray(rawMessage)) {
      const first = rawMessage.find((m) => typeof m === 'string' && m.trim().length > 0)
      if (typeof first === 'string') return first.trim()
    }
  }
  return getMutationErrorMessage(err, 'تعذر إضافة التقييم')
}
