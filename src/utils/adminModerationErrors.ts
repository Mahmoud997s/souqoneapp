import {
  ADMIN_NOTE_MAX_LENGTH,
  ADMIN_NOTE_MIN_LENGTH,
  ADMIN_REASON_MAX_LENGTH,
  ADMIN_REASON_MIN_LENGTH,
  ADMIN_SUSPEND_DAYS_MAX,
  ADMIN_SUSPEND_DAYS_MIN,
  BANNED_TERM_MAX_LENGTH,
  BANNED_TERM_MIN_LENGTH,
  type AdminReportStatus,
  type AdminResolutionAction,
  type BannedTermSeverity,
} from '../types/adminModeration.types'
import { REPORT_REASON_OPTIONS, type ReportReason, type ReportTargetType } from '../types/moderation.types'
import { isAdmin } from './adminRole'

interface HttpLikeError {
  response?: {
    status?: number
    data?: {
      code?: unknown
      message?: unknown
    }
  }
}

export const ADMIN_ERROR_MESSAGES_AR = {
  ADMIN_ONLY_ACTION: 'هذا الإجراء متاح للمدير فقط',
  FORBIDDEN: 'غير مصرح لك بتنفيذ هذا الإجراء',
  SUSPEND_DAYS_REQUIRED: 'يجب تحديد مدة الإيقاف بين 1 و 365 يوماً',
  SUSPEND_DAYS_NOT_ALLOWED: 'مدة الإيقاف مخصصة لإجراء إيقاف المستخدم فقط',
  INVALID_ACTION_FOR_TARGET: 'هذا الإجراء غير متاح لنوع المحتوى المبلّغ عنه',
  TARGET_OWNER_MISSING: 'لا يوجد مالك مرتبط بهذا البلاغ',
  INVALID_LISTING_MODEL: 'نوع الإعلان غير صالح',
  INVALID_BANNED_TERM: 'الكلمة المحظورة غير صالحة أو قصيرة جداً',
  REPORT_ALREADY_RESOLVED: 'تمت معالجة هذا البلاغ مسبقاً، جارٍ تحديث البيانات',
  BANNED_TERM_EXISTS: 'هذه الكلمة مضافة بالفعل إلى قائمة الكلمات المحظورة',
  NOT_FOUND: 'العنصر المطلوب غير موجود أو تم حذفه',
  RATE_LIMITED: 'تم تجاوز حد الطلبات المسموح، يرجى الانتظار قليلاً ثم المحاولة مجدداً',
  GENERIC: 'تعذّر تنفيذ الإجراء، يرجى التحقق من الاتصال والمحاولة مجدداً',
} as const

function extractStatusAndCode(err: unknown): { status?: number; code?: string } {
  if (!err || typeof err !== 'object') return {}
  const httpErr = err as HttpLikeError
  const status = httpErr.response?.status
  const rawCode = httpErr.response?.data?.code
  const code = typeof rawCode === 'string' ? rawCode.trim() : undefined
  return { status, code }
}

export function isReportAlreadyResolvedError(err: unknown): boolean {
  const { status, code } = extractStatusAndCode(err)
  return status === 409 && code === 'REPORT_ALREADY_RESOLVED'
}

export function isAdminForbiddenError(err: unknown): boolean {
  const { status } = extractStatusAndCode(err)
  return status === 403
}

/**
 * Maps backend admin moderation HTTP errors (400/403/404/409/429/other)
 * to clear, user-facing Arabic messages.
 */
export function getAdminModerationErrorMessage(
  err: unknown,
  fallback: string = ADMIN_ERROR_MESSAGES_AR.GENERIC
): string {
  const { status, code } = extractStatusAndCode(err)

  if (code === 'ADMIN_ONLY_ACTION') return ADMIN_ERROR_MESSAGES_AR.ADMIN_ONLY_ACTION
  if (code === 'SUSPEND_DAYS_REQUIRED') return ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_REQUIRED
  if (code === 'SUSPEND_DAYS_NOT_ALLOWED') return ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_NOT_ALLOWED
  if (code === 'INVALID_ACTION_FOR_TARGET') return ADMIN_ERROR_MESSAGES_AR.INVALID_ACTION_FOR_TARGET
  if (code === 'TARGET_OWNER_MISSING') return ADMIN_ERROR_MESSAGES_AR.TARGET_OWNER_MISSING
  if (code === 'INVALID_LISTING_MODEL') return ADMIN_ERROR_MESSAGES_AR.INVALID_LISTING_MODEL
  if (code === 'INVALID_BANNED_TERM') return ADMIN_ERROR_MESSAGES_AR.INVALID_BANNED_TERM
  if (code === 'REPORT_ALREADY_RESOLVED') return ADMIN_ERROR_MESSAGES_AR.REPORT_ALREADY_RESOLVED
  if (code === 'BANNED_TERM_EXISTS') return ADMIN_ERROR_MESSAGES_AR.BANNED_TERM_EXISTS

  if (status === 403) return ADMIN_ERROR_MESSAGES_AR.FORBIDDEN
  if (status === 404) return ADMIN_ERROR_MESSAGES_AR.NOT_FOUND
  if (status === 429) return ADMIN_ERROR_MESSAGES_AR.RATE_LIMITED

  return fallback
}

const REASON_LABELS_MAP: Record<string, string> = Object.fromEntries(
  REPORT_REASON_OPTIONS.map((o) => [o.value, o.labelAr])
)

export function getReportReasonLabelAr(reason: ReportReason | string): string {
  return REASON_LABELS_MAP[reason] ?? reason
}

export function getTargetTypeLabelAr(targetType: ReportTargetType | string): string {
  switch (targetType) {
    case 'LISTING':
      return 'إعلان'
    case 'USER':
      return 'مستخدم'
    case 'MESSAGE':
      return 'رسالة'
    case 'REVIEW':
      return 'تقييم'
    default:
      return targetType
  }
}

export function getReportStatusLabelAr(status: AdminReportStatus | string): string {
  switch (status) {
    case 'OPEN':
      return 'مفتوح'
    case 'ACTIONED':
      return 'تم الإجراء'
    case 'DISMISSED':
      return 'مرفوض'
    default:
      return status
  }
}

export function getActionLabelAr(action: AdminResolutionAction | string): string {
  switch (action) {
    case 'DISMISS':
      return 'تجاهل البلاغ'
    case 'HIDE_TARGET':
      return 'إخفاء المحتوى'
    case 'SUSPEND_OWNER':
      return 'إيقاف الحساب مؤقتاً'
    case 'BAN_OWNER':
      return 'حظر الحساب نهائياً'
    default:
      return action
  }
}

export function getSeverityLabelAr(severity: BannedTermSeverity | string): string {
  switch (severity) {
    case 'BLOCK':
      return 'منع فوري'
    case 'FLAG':
      return 'تنبيه ومراجعة'
    default:
      return severity
  }
}

export function formatAdminTimestamp(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const diffMs = Date.now() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'الآن'
  if (mins < 60) return `منذ ${mins} د`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `منذ ${hours} س`
  const days = Math.floor(hours / 24)
  if (days < 30) return `منذ ${days} يوم`
  return date.toISOString().slice(0, 10)
}

export interface ResolveDecisionValidationResult {
  isValid: boolean
  noteError?: string
  suspendDaysError?: string
  actionError?: string
  parsedSuspendDays?: number
}

export function validateResolveDecision(params: {
  action: AdminResolutionAction | null
  note: string
  suspendDaysText: string
  role?: string | null
}): ResolveDecisionValidationResult {
  const { action, note, suspendDaysText, role } = params
  const result: ResolveDecisionValidationResult = { isValid: true }

  if (!action) {
    result.isValid = false
    result.actionError = 'يرجى اختيار إجراء للمعالجة'
  } else if (action === 'BAN_OWNER' && !isAdmin(role)) {
    result.isValid = false
    result.actionError = ADMIN_ERROR_MESSAGES_AR.ADMIN_ONLY_ACTION
  }

  const trimmedNote = note.trim()
  if (trimmedNote.length < ADMIN_NOTE_MIN_LENGTH) {
    result.isValid = false
    result.noteError = 'يرجى كتابة ملاحظة القرار قبل المتابعة'
  } else if (trimmedNote.length > ADMIN_NOTE_MAX_LENGTH) {
    result.isValid = false
    result.noteError = `الملاحظة يجب ألا تتجاوز ${ADMIN_NOTE_MAX_LENGTH} حرف`
  }

  if (action === 'SUSPEND_OWNER') {
    const trimmedDays = suspendDaysText.trim()
    const parsed = Number(trimmedDays)
    if (
      !trimmedDays ||
      !Number.isInteger(parsed) ||
      parsed < ADMIN_SUSPEND_DAYS_MIN ||
      parsed > ADMIN_SUSPEND_DAYS_MAX
    ) {
      result.isValid = false
      result.suspendDaysError = ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_REQUIRED
    } else {
      result.parsedSuspendDays = parsed
    }
  }

  return result
}

export function validateModerationReason(reason: string): { isValid: boolean; error?: string } {
  const trimmed = reason.trim()
  if (trimmed.length < ADMIN_REASON_MIN_LENGTH) {
    return { isValid: false, error: 'يرجى كتابة سبب الإجراء' }
  }
  if (trimmed.length > ADMIN_REASON_MAX_LENGTH) {
    return { isValid: false, error: `السبب يجب ألا يتجاوز ${ADMIN_REASON_MAX_LENGTH} حرف` }
  }
  return { isValid: true }
}

export function validateBannedTermInput(
  term: string
): { isValid: boolean; error?: string } {
  const trimmed = term.trim()
  if (trimmed.length < BANNED_TERM_MIN_LENGTH) {
    return { isValid: false, error: 'يرجى إدخال الكلمة المراد إضافتها' }
  }
  if (trimmed.length > BANNED_TERM_MAX_LENGTH) {
    return { isValid: false, error: `الكلمة يجب ألا تتجاوز ${BANNED_TERM_MAX_LENGTH} حرف` }
  }
  return { isValid: true }
}
