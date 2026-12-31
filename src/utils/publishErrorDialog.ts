import { toastService } from '../store/toastStore'
import { getApiErrorCode } from './apiError'
import { useTermsGateStore } from '../store/termsGateStore'
import { getDetailErrorKind, getMutationErrorMessage } from './listing-detail/getDetailErrorKind'
import { getPublishRateLimitErrorMessage } from './publishRateLimitError'
import { showErrorDialog } from './showErrorDialog'
import {
  CONTENT_BLOCKED_FIELD_MESSAGE_AR,
  extractContentBlockedInfo,
  isTermsNotAcceptedError,
} from './termsAndContentErrors'

export interface PublishErrorDialogOptions {
  error: unknown
  fallbackMessage: string
  onRetry?: () => void
}

/**
 * Unified publish/upload error dialog for all 7 listing creation/edit screens.
 * - `offline`: shows 'لا يوجد اتصال' with 'offline' icon and optional 'إعادة المحاولة' action.
 * - `timeout`: shows 'انتهت مهلة الاتصال' with 'offline' icon and NO retry button/auto-retry
 *   (until backend idempotency/duplicate guard D-B13 is merged).
 * - All other errors (400/401/403/409/429/500): delegates to showErrorDialog (red 'error' icon).
 */
export function showPublishErrorDialog({
  error,
  fallbackMessage,
  onRetry,
}: PublishErrorDialogOptions): void {
  if (isTermsNotAcceptedError(error)) {
    useTermsGateStore.getState().openFromActionError()
    return
  }

  const blockedInfo = extractContentBlockedInfo(error)
  if (blockedInfo.isContentBlocked) {
    toastService.show({
      kind: 'error',
      title: blockedInfo.topLevelMessage || CONTENT_BLOCKED_FIELD_MESSAGE_AR,
    })
    return
  }

  const kind = getDetailErrorKind(error)

  if (kind === 'offline') {
    const message = 'تعذر الاتصال بالإنترنت. تحقق من اتصالك وأعد المحاولة.'
    if (onRetry) {
      toastService.confirm({
        title: 'لا يوجد اتصال',
        message,
        intent: 'primary',
        confirmLabel: 'إعادة المحاولة',
        cancelLabel: 'إغلاق',
        onConfirm: onRetry,
      })
    } else {
      toastService.show({ kind: 'error', title: message, dedupeKey: 'network-offline' })
    }
    return
  }

  if (kind === 'timeout') {
    toastService.show({
      kind: 'error',
      title: 'انتهت مهلة الاتصال بالخادم، يرجى التحقق من اتصالك قبل المحاولة مجدداً',
      dedupeKey: 'network-offline',
    })
    return
  }

  showErrorDialog(error, fallbackMessage)
}

type ConflictOptions = Pick<
  HandlePublishMutationErrorOptions,
  'error' | 'isEdit' | 'fallbackMessage' | 'onRefetchVersion'
>

function confirmRefetch(onRefetchVersion: () => Promise<void>): void {
  toastService.confirm({
    title: 'تحديث مطلوب',
    message:
      'هذا الإعلان تم تعديله من جهاز آخر. سيتم جلب أحدث نسخة من السيرفر لتتمكن من حفظ تعديلاتك الحالية دون فقدانها.',
    intent: 'primary',
    confirmLabel: 'تحديث الآن',
    cancelLabel: 'إلغاء',
    onConfirm: async () => {
      try {
        await onRefetchVersion()
        toastService.show({
          kind: 'success',
          title: 'تم تحديث النسخة، يمكنك الآن مراجعة بياناتك ومحاولة الحفظ مجدداً',
        })
      } catch {
        toastService.show({ kind: 'error', title: 'تعذر جلب البيانات' })
      }
    },
  })
}

/** A 409 says which conflict it is by its code; the message alone is shown for the ones with no action. */
function handleConflict({ error, isEdit, fallbackMessage, onRefetchVersion }: ConflictOptions): void {
  const code = getApiErrorCode(error)
  if (code === 'DUPLICATE_LISTING') {
    toastService.show({ kind: 'error', title: 'تم نشر إعلان مشابه جداً مؤخراً، يرجى الانتظار قليلاً' })
  } else if (code !== 'LISTING_VERSION_CONFLICT' || !isEdit) {
    toastService.show({ kind: 'error', title: getMutationErrorMessage(error, fallbackMessage) })
  } else if (onRefetchVersion) {
    confirmRefetch(onRefetchVersion)
  } else {
    toastService.show({ kind: 'error', title: 'تم تعديل هذا الإعلان مؤخراً أو يوجد تعارض في البيانات' })
  }
}

export interface MappedBackendErrorsResult {
  fieldErrors: Record<string, string>
  firstInvalidStep: number | null
}

export interface HandlePublishMutationErrorOptions {
  error: unknown
  isEdit: boolean
  fallbackMessage: string
  onRetry?: () => void
  onRefetchVersion?: () => Promise<void>
  mapBackendErrors?: (errorResponse: unknown) => MappedBackendErrorsResult
  onFieldErrors?: (fieldErrors: Record<string, string>, firstInvalidStep: number | null) => void
}

/**
 * Shared submit-mutation error handler matching cars' canonical branching:
 * - 409 stale version on edit: confirm dialog that refetches latest version (or conflict alert if no refetcher)
 * - 409 similar ad: similar-ad alert
 * - any other 409: the server's own message
 * - 429: existing rate-limit message
 * - 400: map backend field errors to fields, jump to firstInvalidStep, and alert
 * - offline / timeout / other: delegates to showPublishErrorDialog
 */
export function handlePublishMutationError({
  error,
  isEdit,
  fallbackMessage,
  onRetry,
  onRefetchVersion,
  mapBackendErrors,
  onFieldErrors,
}: HandlePublishMutationErrorOptions): void {
  const errObj = error as { response?: { status?: number; data?: unknown } } | null | undefined
  const status = errObj?.response?.status

  if (isTermsNotAcceptedError(error)) {
    useTermsGateStore.getState().openFromActionError()
    return
  }

  if (status === 409) {
    handleConflict({ error, isEdit, fallbackMessage, onRefetchVersion })
    return
  }

  if (status === 429) {
    toastService.show({ kind: 'error', title: getPublishRateLimitErrorMessage(error) })
    return
  }

  if (status === 400) {
    if (mapBackendErrors && onFieldErrors) {
      const mapped = mapBackendErrors(errObj?.response?.data)
      if (Object.keys(mapped.fieldErrors).length > 0) {
        onFieldErrors(mapped.fieldErrors, mapped.firstInvalidStep)
        const firstMsg = Object.values(mapped.fieldErrors)[0]
        toastService.show({
          kind: 'warning',
          title: firstMsg || 'يرجى مراجعة الحقول المشار إليها بالأحمر',
        })
        return
      }
    }
    const blockedInfo = extractContentBlockedInfo(error)
    if (blockedInfo.isContentBlocked) {
      toastService.show({
        kind: 'error',
        title: blockedInfo.topLevelMessage || CONTENT_BLOCKED_FIELD_MESSAGE_AR,
      })
      return
    }
    toastService.show({ kind: 'error', title: getMutationErrorMessage(error, fallbackMessage) })
    return
  }

  showPublishErrorDialog({
    error,
    fallbackMessage,
    onRetry,
  })
}
