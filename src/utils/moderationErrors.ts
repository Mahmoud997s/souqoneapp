import type { ModerationHiddenInfo } from '../types/moderation.types'

interface HttpLikeError {
  code?: string
  message?: string
  response?: {
    status?: number
    data?: {
      code?: string
      message?: string | string[]
    }
  }
}

export const USER_BLOCKED_MESSAGE_AR = 'لا يمكنك التواصل مع هذا المستخدم حالياً بسبب حظر بين الحسابين'
export const REPORT_ALREADY_REPORTED_AR = 'سبق وبلّغت عن هذا المحتوى'
export const REPORT_SUCCESS_AR = 'تم إرسال البلاغ بنجاح، سيراجعه فريقنا قريباً'
export const BLOCK_CONFIRM_TITLE_AR = 'حظر هذا المستخدم؟'
export const BLOCK_CONFIRM_MESSAGE_AR =
  'لن تتمكن من مراسلة هذا المستخدم أو رؤية إعلاناته، ولن يتمكن هو من مراسلتك أو تقييمك.'

function asHttpError(err: unknown): HttpLikeError {
  if (!err || typeof err !== 'object') return {}
  return err as HttpLikeError
}

export function getModerationErrorCode(err: unknown): string | undefined {
  const httpErr = asHttpError(err)
  const dataCode = httpErr.response?.data?.code
  return typeof dataCode === 'string' ? dataCode : undefined
}

export function isUserBlockedError(err: unknown): boolean {
  const httpErr = asHttpError(err)
  if (httpErr.response?.status === 403 && httpErr.response?.data?.code === 'USER_BLOCKED') {
    return true
  }
  return false
}

function isNetworkOrTimeout(httpErr: HttpLikeError): boolean {
  return (
    httpErr.code === 'ERR_NETWORK' ||
    httpErr.code === 'ECONNABORTED' ||
    httpErr.code === 'ETIMEDOUT' ||
    httpErr.message === 'Network Error' ||
    httpErr.message === 'Network request failed'
  )
}

export function getReportErrorMessage(err: unknown): string {
  const httpErr = asHttpError(err)
  const status = httpErr.response?.status
  const code = httpErr.response?.data?.code

  if (code === 'SELF_REPORT') {
    return 'لا يمكنك الإبلاغ عن محتواك الخاص'
  }
  if (code === 'REPORT_LIMIT' || status === 429) {
    return 'تجاوزت الحد المسموح من البلاغات حالياً، يرجى المحاولة لاحقاً'
  }
  if (status === 404) {
    return 'المحتوى لم يعد متاحاً'
  }
  if (code === 'TARGET_MODEL_REQUIRED') {
    return 'تعذّر تحديد نوع الإعلان، يرجى المحاولة مجدداً'
  }
  if (isNetworkOrTimeout(httpErr)) {
    return 'تعذّر الاتصال بالإنترنت، يرجى التحقق من الشبكة والمحاولة مجدداً'
  }
  if (status !== undefined && status >= 500) {
    return 'حدث خطأ في الخادم، يرجى المحاولة لاحقاً'
  }
  return 'تعذّر إرسال البلاغ، يرجى المحاولة مرة أخرى'
}

export function getBlockErrorMessage(err: unknown, mode: 'block' | 'unblock' = 'block'): string {
  const httpErr = asHttpError(err)
  const status = httpErr.response?.status
  const code = httpErr.response?.data?.code

  if (code === 'SELF_BLOCK') {
    return 'لا يمكنك حظر حسابك الخاص'
  }
  if (code === 'BLOCK_LIMIT') {
    return 'وصلت للحد الأقصى لقائمة المستخدمين المحظورين'
  }
  if (status === 404) {
    return 'المستخدم غير موجود'
  }
  if (isNetworkOrTimeout(httpErr)) {
    return 'تعذّر الاتصال بالإنترنت، يرجى المحاولة مجدداً'
  }
  return mode === 'block'
    ? 'تعذّر حظر المستخدم، يرجى المحاولة مرة أخرى'
    : 'تعذّر إلغاء الحظر، يرجى المحاولة مرة أخرى'
}

export function extractModerationHiddenInfo(raw: unknown): ModerationHiddenInfo {
  if (!raw || typeof raw !== 'object') {
    return { hiddenByModeration: false, moderationReason: null }
  }
  const record = raw as Record<string, unknown>
  const hiddenByModeration = record.hiddenByModeration === true
  const rawReason = record.moderationReason
  const moderationReason =
    typeof rawReason === 'string' && rawReason.trim().length > 0 ? rawReason.trim() : null
  return { hiddenByModeration, moderationReason }
}
