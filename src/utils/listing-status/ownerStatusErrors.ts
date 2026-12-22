import { getApiErrorCode, getApiErrorStatus, hasApiFieldError } from '../apiError'
import { getDetailErrorKind, getMutationErrorMessage } from '../listing-detail/getDetailErrorKind'
import { getPublishRateLimitErrorMessage } from '../publishRateLimitError'
import { isProfilePhoneRequiredError, promptProfilePhoneRequired } from '../profilePhoneGuard'
import { toastService } from '../../store/toastStore'

/**
 * Why an owner status change (archive, restore, mark sold, ...) or an operator availability
 * switch failed. One list for every section, read from the server's answer:
 * 400 INVALID_STATUS_TRANSITION, 409 for a stale version, the images REQUIRED field error on a
 * restore without photos, 429 for the publish rate limit.
 */
export type OwnerStatusErrorKind =
  | 'offline'
  | 'timeout'
  | 'staleVersion'
  | 'invalidTransition'
  | 'imagesRequired'
  | 'phoneRequired'
  | 'rateLimited'
  | 'accountBanned'
  | 'accountSuspended'
  | 'other'

export function classifyOwnerStatusError(err: unknown): OwnerStatusErrorKind {
  const detailKind = getDetailErrorKind(err)
  if (detailKind === 'offline') return 'offline'
  if (detailKind === 'timeout') return 'timeout'
  const status = getApiErrorStatus(err)
  if (status === 409) return 'staleVersion'
  if (status === 429) return 'rateLimited'
  if (hasApiFieldError(err, 'images', 'REQUIRED')) return 'imagesRequired'
  if (isProfilePhoneRequiredError(err)) return 'phoneRequired'
  const code = getApiErrorCode(err)
  if (code === 'INVALID_STATUS_TRANSITION') return 'invalidTransition'
  if (code === 'ACCOUNT_BANNED') return 'accountBanned'
  if (code === 'ACCOUNT_SUSPENDED') return 'accountSuspended'
  return 'other'
}

const OWNER_STATUS_ERROR_MESSAGES: Record<Exclude<OwnerStatusErrorKind, 'rateLimited' | 'other'>, string> = {
  offline: 'تعذر الاتصال بالإنترنت. يرجى التحقق من اتصالك والمحاولة مجدداً.',
  timeout: 'انتهت مهلة الاتصال بالخادم. يرجى إعادة المحاولة.',
  staleVersion: 'تم تعديل الإعلان من جهاز آخر، يرجى التحديث والمحاولة مجدداً',
  invalidTransition: 'لا يمكن تغيير حالة الإعلان من حالته الحالية إلى الحالة المطلوبة.',
  imagesRequired: 'أضف صورة واحدة على الأقل قبل نشر الإعلان',
  phoneRequired: 'يجب إضافة رقم هاتفك في الملف الشخصي قبل تفعيل الإعلان.',
  accountBanned: 'حسابك محظور ولا يمكنك تنفيذ هذا الإجراء.',
  accountSuspended: 'حسابك موقوف مؤقتاً ولا يمكنك تنفيذ هذا الإجراء.',
}

export const OWNER_STATUS_FALLBACK_MESSAGE = 'تعذّر تنفيذ الإجراء. حاول مرة أخرى.'

/** The Arabic toast text for a failed owner status change. */
export function getOwnerStatusErrorMessage(err: unknown): string {
  const kind = classifyOwnerStatusError(err)
  if (kind === 'rateLimited') return getPublishRateLimitErrorMessage(err)
  if (kind === 'other') return getMutationErrorMessage(err, OWNER_STATUS_FALLBACK_MESSAGE)
  return OWNER_STATUS_ERROR_MESSAGES[kind]
}

export interface OwnerStatusErrorHandlers {
  /** Opens the listing's edit flow on the photos step, after a restore refused for missing photos. */
  onAddImages: () => void
  /**
   * Reloads the listing after a stale version, so the next try sends the current one. Detail
   * owner hooks reload the detail themselves before the error reaches the screen.
   */
  onStaleVersion?: () => void
}

/**
 * Shows a failed owner status change to the owner, the same way in my listings and on every
 * detail screen: a prompt to add photos, the profile phone prompt, or a toast.
 */
export function showOwnerStatusError(err: unknown, handlers: OwnerStatusErrorHandlers): void {
  const kind = classifyOwnerStatusError(err)
  if (kind === 'imagesRequired') {
    toastService.confirm({
      title: 'لا يمكن نشر الإعلان',
      message: OWNER_STATUS_ERROR_MESSAGES.imagesRequired,
      intent: 'primary',
      confirmLabel: 'تعديل الإعلان',
      cancelLabel: 'إلغاء',
      onConfirm: handlers.onAddImages,
    })
    return
  }
  if (kind === 'phoneRequired') {
    promptProfilePhoneRequired()
    return
  }
  if (kind === 'staleVersion') handlers.onStaleVersion?.()
  toastService.show({ kind: 'error', title: getOwnerStatusErrorMessage(err) })
}
