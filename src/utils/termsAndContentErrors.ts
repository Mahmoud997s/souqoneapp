import type { User } from '../types/auth.types'

interface HttpLikeError {
  response?: {
    status?: number
    data?: {
      code?: unknown
      message?: unknown
      fieldErrors?: unknown
    }
  }
}

export const CONTENT_BLOCKED_FIELD_MESSAGE_AR =
  'النص يحتوي على كلمات غير مسموح بها — عدّل الصياغة'

export const TERMS_NOT_ACCEPTED_MESSAGE_AR =
  'يجب الموافقة على أحدث نسخة من الشروط والأحكام للمتابعة'

export const TERMS_REQUIRED_MESSAGE_AR =
  'يجب الموافقة على الشروط والأحكام وسياسة الخصوصية لإنشاء الحساب'

export const AGE_CONFIRMATION_LABEL_AR = 'أؤكد أن عمري 18 سنة أو أكثر'

export const AGE_CONFIRMATION_REQUIRED_MESSAGE_AR =
  'يجب تأكيد أن عمرك 18 سنة أو أكثر لإنشاء الحساب'

export const TERMS_VERSION_MISMATCH_MESSAGE_AR =
  'تم تحديث نسخة الشروط والأحكام، يرجى مراجعتها والموافقة مجدداً'

function unwrapErrorResponse(err: unknown): {
  status?: number
  data?: Record<string, unknown>
} {
  if (!err || typeof err !== 'object') return {}
  const httpErr = err as HttpLikeError
  if (httpErr.response && typeof httpErr.response === 'object') {
    const data =
      httpErr.response.data && typeof httpErr.response.data === 'object'
        ? (httpErr.response.data as Record<string, unknown>)
        : undefined
    return { status: httpErr.response.status, data }
  }
  const direct = err as Record<string, unknown>
  const status = typeof direct.statusCode === 'number' ? direct.statusCode : undefined
  return { status, data: direct }
}

export function isTermsNotAcceptedError(err: unknown): boolean {
  const { status, data } = unwrapErrorResponse(err)
  return status === 403 && data?.code === 'TERMS_NOT_ACCEPTED'
}

export function isTermsRequiredError(err: unknown): boolean {
  const { status, data } = unwrapErrorResponse(err)
  return status === 400 && data?.code === 'TERMS_REQUIRED'
}

export function isAgeConfirmationRequiredError(err: unknown): boolean {
  const { status, data } = unwrapErrorResponse(err)
  return status === 400 && data?.code === 'AGE_CONFIRMATION_REQUIRED'
}

export function isOAuthConsentRequiredError(err: unknown): boolean {
  return isTermsRequiredError(err) || isAgeConfirmationRequiredError(err)
}

export function isTermsVersionMismatchError(err: unknown): boolean {
  const { status, data } = unwrapErrorResponse(err)
  return status === 400 && data?.code === 'TERMS_VERSION_MISMATCH'
}

export function isContentBlockedError(err: unknown): boolean {
  const { status, data } = unwrapErrorResponse(err)
  if (status !== undefined && status !== 400) return false
  if (!data) return false
  if (data.code === 'CONTENT_BLOCKED') return true
  if (Array.isArray(data.fieldErrors)) {
    return data.fieldErrors.some(
      (item) =>
        item &&
        typeof item === 'object' &&
        (item as { code?: unknown }).code === 'CONTENT_BLOCKED'
    )
  }
  return false
}

export interface ContentBlockedExtraction {
  isContentBlocked: boolean
  fieldErrors: Record<string, string>
  topLevelMessage: string | null
}

/**
 * Extracts `CONTENT_BLOCKED` field-level and top-level messages safely.
 * Never logs or echoes user-submitted text.
 */
export function extractContentBlockedInfo(err: unknown): ContentBlockedExtraction {
  const { status, data } = unwrapErrorResponse(err)
  if ((status !== undefined && status !== 400) || !data) {
    return { isContentBlocked: false, fieldErrors: {}, topLevelMessage: null }
  }

  const fieldErrors: Record<string, string> = {}
  let foundBlockedCode = data.code === 'CONTENT_BLOCKED'

  if (Array.isArray(data.fieldErrors)) {
    for (const item of data.fieldErrors) {
      if (!item || typeof item !== 'object') continue
      const entry = item as { field?: unknown; code?: unknown; message?: unknown }
      if (entry.code === 'CONTENT_BLOCKED') {
        foundBlockedCode = true
        if (typeof entry.field === 'string' && entry.field.trim().length > 0) {
          fieldErrors[entry.field.trim()] = CONTENT_BLOCKED_FIELD_MESSAGE_AR
        }
      }
    }
  }

  let topLevelMessage: string | null = null
  if (typeof data.message === 'string' && data.message.trim().length > 0) {
    topLevelMessage = data.message.trim()
  } else if (Array.isArray(data.message)) {
    const first = data.message.find((m) => typeof m === 'string' && m.trim().length > 0)
    if (typeof first === 'string') {
      topLevelMessage = first.trim()
    }
  }

  return {
    isContentBlocked: foundBlockedCode,
    fieldErrors,
    topLevelMessage: foundBlockedCode
      ? topLevelMessage || CONTENT_BLOCKED_FIELD_MESSAGE_AR
      : topLevelMessage,
  }
}

/**
 * Returns true ONLY when the server reports a `currentTermsVersion` and the
 * user's accepted `termsVersion` does not match it.
 * When `currentTermsVersion` is absent (old backend), returns false.
 */
export function needsTermsAcceptance(
  user: Pick<User, 'termsVersion' | 'currentTermsVersion'> | null | undefined
): boolean {
  if (!user) return false
  const current =
    typeof user.currentTermsVersion === 'string' ? user.currentTermsVersion.trim() : ''
  if (!current) return false
  return user.termsVersion !== current
}
