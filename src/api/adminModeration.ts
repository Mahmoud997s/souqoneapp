import { apiClient } from './client'
import {
  ADMIN_NOTE_MAX_LENGTH,
  ADMIN_NOTE_MIN_LENGTH,
  ADMIN_REASON_MAX_LENGTH,
  ADMIN_REASON_MIN_LENGTH,
  ADMIN_REPORTS_MAX_LIMIT,
  ADMIN_SUSPEND_DAYS_MAX,
  ADMIN_SUSPEND_DAYS_MIN,
  BANNED_TERMS_MAX_LIMIT,
  BANNED_TERM_MAX_LENGTH,
  BANNED_TERM_MIN_LENGTH,
  VALID_LISTING_MODELS,
  type AdminOpenCountResponse,
  type AdminReportDetailResponse,
  type AdminReportStatus,
  type AdminReportsListResponse,
  type AdminResolutionAction,
  type BannedTermItem,
  type BannedTermSeverity,
  type BannedTermsListResponse,
  type CreateBannedTermInput,
  type CreateBannedTermPayload,
  type DeleteBannedTermResponse,
  type GetAdminReportsParams,
  type GetBannedTermsParams,
  type ListingModerationResponse,
  type MessageHideResponse,
  type ModerationReasonInput,
  type ModerationReasonPayload,
  type ResolveReportInput,
  type ResolveReportPayload,
  type ResolveReportResponse,
  type ReviewModerationResponse,
} from '../types/adminModeration.types'
import type { ReportTargetType, ReportableListingModel } from '../types/moderation.types'

export const GET_ADMIN_REPORTS_ALLOWED_PARAMS = [
  'status',
  'targetType',
  'page',
  'limit',
] as const

export const RESOLVE_REPORT_ALLOWED_KEYS = ['action', 'note', 'suspendDays'] as const
export const MODERATION_REASON_ALLOWED_KEYS = ['reason'] as const
export const GET_BANNED_TERMS_ALLOWED_PARAMS = ['severity', 'page', 'limit'] as const
export const CREATE_BANNED_TERM_ALLOWED_KEYS = ['term', 'severity'] as const

const VALID_REPORT_STATUSES: readonly AdminReportStatus[] = ['OPEN', 'ACTIONED', 'DISMISSED']
const VALID_TARGET_TYPES: readonly ReportTargetType[] = ['LISTING', 'USER', 'MESSAGE', 'REVIEW']
const VALID_ACTIONS: readonly AdminResolutionAction[] = [
  'DISMISS',
  'HIDE_TARGET',
  'SUSPEND_OWNER',
  'BAN_OWNER',
]
const VALID_SEVERITIES: readonly BannedTermSeverity[] = ['BLOCK', 'FLAG']

function assertNonEmptyId(id: string, label: string): string {
  const trimmed = id.trim()
  if (!trimmed) {
    throw new Error(`${label} is required`)
  }
  return trimmed
}

function assertValidListingModel(model: ReportableListingModel): ReportableListingModel {
  if (!VALID_LISTING_MODELS.includes(model)) {
    throw new Error('INVALID_LISTING_MODEL')
  }
  return model
}

export function buildGetAdminReportsParams(
  params?: GetAdminReportsParams
): Record<string, string | number> | undefined {
  if (!params) return undefined
  const out: Record<string, string | number> = {}
  if (params.status && VALID_REPORT_STATUSES.includes(params.status)) {
    out.status = params.status
  }
  if (params.targetType && VALID_TARGET_TYPES.includes(params.targetType)) {
    out.targetType = params.targetType
  }
  if (typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1) {
    out.page = params.page
  }
  if (typeof params.limit === 'number' && Number.isInteger(params.limit) && params.limit >= 1) {
    out.limit = Math.min(ADMIN_REPORTS_MAX_LIMIT, params.limit)
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/**
 * Builds a strict `forbidNonWhitelisted: true`-compliant payload for
 * `POST /admin/reports/:id/resolve`.
 * - `note`: required 1..500 chars.
 * - `suspendDays`: REQUIRED integer 1..365 for `SUSPEND_OWNER`, FORBIDDEN for all other actions.
 */
export function buildResolveReportPayload(input: ResolveReportInput): ResolveReportPayload {
  if (!VALID_ACTIONS.includes(input.action)) {
    throw new Error('Invalid resolution action')
  }

  const note = input.note.trim()
  if (note.length < ADMIN_NOTE_MIN_LENGTH || note.length > ADMIN_NOTE_MAX_LENGTH) {
    throw new Error('note must be between 1 and 500 characters')
  }

  if (input.action === 'SUSPEND_OWNER') {
    const days = input.suspendDays
    if (
      typeof days !== 'number' ||
      !Number.isInteger(days) ||
      days < ADMIN_SUSPEND_DAYS_MIN ||
      days > ADMIN_SUSPEND_DAYS_MAX
    ) {
      throw new Error('SUSPEND_DAYS_REQUIRED')
    }
    return {
      action: input.action,
      note,
      suspendDays: days,
    }
  }

  if (input.suspendDays !== undefined) {
    throw new Error('SUSPEND_DAYS_NOT_ALLOWED')
  }

  return {
    action: input.action,
    note,
  }
}

/**
 * Builds a strict `forbidNonWhitelisted: true`-compliant `{ reason }` payload (1..300 chars).
 */
export function buildModerationReasonPayload(
  input: ModerationReasonInput
): ModerationReasonPayload {
  const reason = input.reason.trim()
  if (reason.length < ADMIN_REASON_MIN_LENGTH || reason.length > ADMIN_REASON_MAX_LENGTH) {
    throw new Error('reason must be between 1 and 300 characters')
  }
  return { reason }
}

export function buildGetBannedTermsParams(
  params?: GetBannedTermsParams
): Record<string, string | number> | undefined {
  if (!params) return undefined
  const out: Record<string, string | number> = {}
  if (params.severity && VALID_SEVERITIES.includes(params.severity)) {
    out.severity = params.severity
  }
  if (typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1) {
    out.page = params.page
  }
  if (typeof params.limit === 'number' && Number.isInteger(params.limit) && params.limit >= 1) {
    out.limit = Math.min(BANNED_TERMS_MAX_LIMIT, params.limit)
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/**
 * Builds a strict `forbidNonWhitelisted: true`-compliant `{ term, severity }` payload.
 */
export function buildCreateBannedTermPayload(
  input: CreateBannedTermInput
): CreateBannedTermPayload {
  const term = input.term.trim()
  if (term.length < BANNED_TERM_MIN_LENGTH || term.length > BANNED_TERM_MAX_LENGTH) {
    throw new Error('INVALID_BANNED_TERM')
  }
  if (!VALID_SEVERITIES.includes(input.severity)) {
    throw new Error('Invalid severity')
  }
  return {
    term,
    severity: input.severity,
  }
}

export const adminModerationApi = {
  getOpenCount: () =>
    apiClient.get<AdminOpenCountResponse>('/admin/reports/open-count', {
      skipErrorDialog: true,
    }),

  listReports: (params?: GetAdminReportsParams) => {
    const queryParams = buildGetAdminReportsParams(params)
    return apiClient.get<AdminReportsListResponse>(
      '/admin/reports',
      queryParams ? { params: queryParams, skipErrorDialog: true } : { skipErrorDialog: true }
    )
  },

  getReportDetail: async (id: string) => {
    const cleanId = assertNonEmptyId(id, 'reportId')
    return apiClient.get<AdminReportDetailResponse>(
      `/admin/reports/${encodeURIComponent(cleanId)}`,
      { skipErrorDialog: true }
    )
  },

  resolveReport: async (id: string, input: ResolveReportInput) => {
    const cleanId = assertNonEmptyId(id, 'reportId')
    const payload = buildResolveReportPayload(input)
    return apiClient.post<ResolveReportResponse>(
      `/admin/reports/${encodeURIComponent(cleanId)}/resolve`,
      payload,
      { skipErrorDialog: true }
    )
  },

  hideListing: async (
    model: ReportableListingModel,
    id: string,
    input: ModerationReasonInput
  ) => {
    const validModel = assertValidListingModel(model)
    const cleanId = assertNonEmptyId(id, 'listingId')
    const payload = buildModerationReasonPayload(input)
    return apiClient.post<ListingModerationResponse>(
      `/admin/listings/${encodeURIComponent(validModel)}/${encodeURIComponent(cleanId)}/hide`,
      payload,
      { skipErrorDialog: true }
    )
  },

  restoreListing: async (
    model: ReportableListingModel,
    id: string,
    input: ModerationReasonInput
  ) => {
    const validModel = assertValidListingModel(model)
    const cleanId = assertNonEmptyId(id, 'listingId')
    const payload = buildModerationReasonPayload(input)
    return apiClient.post<ListingModerationResponse>(
      `/admin/listings/${encodeURIComponent(validModel)}/${encodeURIComponent(cleanId)}/restore`,
      payload,
      { skipErrorDialog: true }
    )
  },

  hideMessage: async (id: string, input: ModerationReasonInput) => {
    const cleanId = assertNonEmptyId(id, 'messageId')
    const payload = buildModerationReasonPayload(input)
    return apiClient.post<MessageHideResponse>(
      `/admin/messages/${encodeURIComponent(cleanId)}/hide`,
      payload,
      { skipErrorDialog: true }
    )
  },

  hideReview: async (id: string, input: ModerationReasonInput) => {
    const cleanId = assertNonEmptyId(id, 'reviewId')
    const payload = buildModerationReasonPayload(input)
    return apiClient.post<ReviewModerationResponse>(
      `/admin/reviews/${encodeURIComponent(cleanId)}/hide`,
      payload,
      { skipErrorDialog: true }
    )
  },

  restoreReview: async (id: string, input: ModerationReasonInput) => {
    const cleanId = assertNonEmptyId(id, 'reviewId')
    const payload = buildModerationReasonPayload(input)
    return apiClient.post<ReviewModerationResponse>(
      `/admin/reviews/${encodeURIComponent(cleanId)}/restore`,
      payload,
      { skipErrorDialog: true }
    )
  },

  listBannedTerms: (params?: GetBannedTermsParams) => {
    const queryParams = buildGetBannedTermsParams(params)
    return apiClient.get<BannedTermsListResponse>(
      '/admin/banned-terms',
      queryParams ? { params: queryParams, skipErrorDialog: true } : { skipErrorDialog: true }
    )
  },

  createBannedTerm: async (input: CreateBannedTermInput) => {
    const payload = buildCreateBannedTermPayload(input)
    return apiClient.post<BannedTermItem>('/admin/banned-terms', payload, {
      skipErrorDialog: true,
    })
  },

  deleteBannedTerm: async (id: string) => {
    const cleanId = assertNonEmptyId(id, 'bannedTermId')
    return apiClient.delete<DeleteBannedTermResponse>(
      `/admin/banned-terms/${encodeURIComponent(cleanId)}`,
      { skipErrorDialog: true }
    )
  },
}
