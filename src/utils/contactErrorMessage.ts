import { getDetailErrorKind } from './listing-detail/getDetailErrorKind'
import { isUserBlockedError, USER_BLOCKED_MESSAGE_AR } from './moderationErrors'
import { TERMS_NOT_ACCEPTED_MESSAGE_AR, isTermsNotAcceptedError } from './termsAndContentErrors'

type ErrorWithMessage = {
  message?: unknown
  response?: { data?: { message?: unknown } }
}

function readMessage(err: unknown): unknown {
  if (typeof err !== 'object' || err === null) return undefined
  const e = err as ErrorWithMessage
  return e.response?.data?.message ?? e.message
}

/**
 * The Arabic message shown when a contact action (call, WhatsApp, chat) fails.
 * Terms and blocked-user errors get their fixed texts, offline and timeout get
 * their own, otherwise the backend message, otherwise the fallback.
 */
export function contactErrorMessage(err: unknown, fallback: string): string {
  if (isTermsNotAcceptedError(err)) {
    return TERMS_NOT_ACCEPTED_MESSAGE_AR
  }
  if (isUserBlockedError(err)) {
    return USER_BLOCKED_MESSAGE_AR
  }
  const kind = getDetailErrorKind(err)
  if (kind === 'offline') {
    return 'تعذر الاتصال بالإنترنت. يرجى التحقق من اتصالك والمحاولة مجدداً'
  }
  if (kind === 'timeout') {
    return 'انتهت مهلة الاتصال بالخادم. يرجى إعادة المحاولة'
  }
  const msg = readMessage(err) ?? fallback
  if (Array.isArray(msg)) {
    return msg.join('\n')
  }
  if (typeof msg === 'string') {
    return msg
  }
  return fallback
}
