import type { PaginationMeta } from './my-listings.types'
import type {
  ReportReason,
  ReportTargetType,
  ReportableListingModel,
} from './moderation.types'

export type AdminReportStatus = 'OPEN' | 'ACTIONED' | 'DISMISSED'
export type AdminReportSource = 'USER' | 'AUTO_FILTER' | (string & {})
export type AdminResolutionAction =
  | 'DISMISS'
  | 'HIDE_TARGET'
  | 'SUSPEND_OWNER'
  | 'BAN_OWNER'
export type BannedTermSeverity = 'BLOCK' | 'FLAG'

export const ADMIN_NOTE_MIN_LENGTH = 1
export const ADMIN_NOTE_MAX_LENGTH = 500
export const ADMIN_REASON_MIN_LENGTH = 1
export const ADMIN_REASON_MAX_LENGTH = 300
export const ADMIN_SUSPEND_DAYS_MIN = 1
export const ADMIN_SUSPEND_DAYS_MAX = 365
export const BANNED_TERM_MIN_LENGTH = 1
export const BANNED_TERM_MAX_LENGTH = 100
export const ADMIN_REPORTS_MAX_LIMIT = 50
export const BANNED_TERMS_MAX_LIMIT = 100

export const VALID_LISTING_MODELS: readonly ReportableListingModel[] = [
  'listing',
  'busListing',
  'equipmentListing',
  'operatorListing',
  'sparePart',
  'carService',
] as const

export interface AdminOpenCountResponse {
  openCount: number
}

/**
 * Owner preview returned by the server.
 * `phone` and `email` are already masked by the backend (`+968***67`, `s***@domain`).
 */
export interface AdminReportOwnerPreview {
  id: string
  displayName?: string | null
  username?: string | null
  phone?: string | null
  email?: string | null
}

export interface AdminReportTargetPreview {
  exists: boolean
  title?: string | null
  firstImage?: string | null
  hiddenByModeration?: boolean
  isDeleted?: boolean
  owner: AdminReportOwnerPreview | null
}

export interface AdminReportListItem {
  representativeReportId: string
  targetType: ReportTargetType
  targetId: string
  targetModel: ReportableListingModel | null
  status: AdminReportStatus
  source: AdminReportSource
  reporterCount: number
  topReason: ReportReason
  firstReportedAt: string
  lastReportedAt: string
  targetPreview: AdminReportTargetPreview
}

export interface AdminReportsListResponse {
  items: AdminReportListItem[]
  meta: PaginationMeta
}

export interface AdminReportDetailRecord {
  id: string
  source: AdminReportSource
  targetType: ReportTargetType
  targetId: string
  targetModel: ReportableListingModel | null
  targetOwnerId: string | null
  reason: ReportReason
  details: string | null
  status: AdminReportStatus
  resolvedById: string | null
  resolvedAt: string | null
  action: AdminResolutionAction | null
  resolutionNote: string | null
  createdAt: string
}

export interface AdminTargetReportEntry {
  reason: ReportReason
  details: string | null
  createdAt: string
}

export interface AdminOwnerAuditAction {
  id: string
  action: string
  targetType: string | null
  targetId: string | null
  reason: string | null
  createdAt: string
}

export interface AdminOwnerHistory {
  ownerId: string | null
  previousReportCount: number
  previousAuditActions: AdminOwnerAuditAction[]
}

export interface AdminReportDetailResponse {
  report: AdminReportDetailRecord
  targetPreview: AdminReportTargetPreview
  targetReports: AdminTargetReportEntry[]
  ownerHistory: AdminOwnerHistory | null
}

export interface GetAdminReportsParams {
  status?: AdminReportStatus
  targetType?: ReportTargetType
  page?: number
  limit?: number
}

export interface ResolveReportInput {
  action: AdminResolutionAction
  note: string
  suspendDays?: number
}

export interface ResolveReportPayload {
  action: AdminResolutionAction
  note: string
  suspendDays?: number
}

export interface ResolveReportResponse {
  reportId: string
  targetType: ReportTargetType
  targetId: string
  action: AdminResolutionAction
  status: 'DISMISSED' | 'ACTIONED'
  closedCount: number
  resolvedAt: string
}

export interface ModerationReasonInput {
  reason: string
}

export interface ModerationReasonPayload {
  reason: string
}

export interface ListingModerationResponse {
  id: string
  model: ReportableListingModel
  hiddenByModeration: boolean
  moderationReason: string | null
  moderatedAt: string | null
  moderatedById: string | null
  alreadyInState: boolean
}

export interface MessageHideResponse {
  id: string
  conversationId: string
  isDeleted: boolean
  moderatedAt: string | null
  alreadyInState: boolean
}

export interface ReviewModerationResponse {
  id: string
  hiddenByModeration: boolean
  moderationReason: string | null
  moderatedAt: string | null
  moderatedById: string | null
  alreadyInState: boolean
}

export interface BannedTermItem {
  id: string
  term: string
  normalized: string
  severity: BannedTermSeverity
  createdById: string | null
  createdAt: string
}

export interface BannedTermsListResponse {
  items: BannedTermItem[]
  meta: PaginationMeta
}

export interface GetBannedTermsParams {
  severity?: BannedTermSeverity
  page?: number
  limit?: number
}

export interface CreateBannedTermInput {
  term: string
  severity: BannedTermSeverity
}

export interface CreateBannedTermPayload {
  term: string
  severity: BannedTermSeverity
}

export interface DeleteBannedTermResponse {
  id: string
  deleted: boolean
}
