import type { PaginationMeta } from './my-listings.types'

export type ReportTargetType = 'LISTING' | 'USER' | 'MESSAGE' | 'REVIEW'

export type ReportableListingModel =
  | 'listing'
  | 'busListing'
  | 'equipmentListing'
  | 'operatorListing'
  | 'sparePart'
  | 'carService'

export type ReportReason =
  | 'SCAM'
  | 'PROHIBITED_ITEM'
  | 'OFFENSIVE'
  | 'HARASSMENT'
  | 'SPAM_DUPLICATE'
  | 'WRONG_INFO'
  | 'OTHER'

export interface ReportReasonOption {
  value: ReportReason
  labelAr: string
}

export const REPORT_REASON_OPTIONS: readonly ReportReasonOption[] = [
  { value: 'SCAM', labelAr: 'احتيال أو نصب' },
  { value: 'PROHIBITED_ITEM', labelAr: 'سلعة محظورة أو مخالفة' },
  { value: 'OFFENSIVE', labelAr: 'محتوى مسيء أو غير لائق' },
  { value: 'HARASSMENT', labelAr: 'مضايقة أو إزعاج' },
  { value: 'SPAM_DUPLICATE', labelAr: 'إعلان مكرر أو مزعج' },
  { value: 'WRONG_INFO', labelAr: 'معلومات مضللة أو خاطئة' },
  { value: 'OTHER', labelAr: 'سبب آخر' },
] as const

export const REPORT_DETAILS_MAX_LENGTH = 500
export const REPORT_TARGET_ID_MAX_LENGTH = 100

export interface CreateReportInput {
  targetType: ReportTargetType
  targetId: string
  targetModel?: ReportableListingModel
  reason: ReportReason
  details?: string
}

export interface CreateReportPayload {
  targetType: ReportTargetType
  targetId: string
  targetModel?: ReportableListingModel
  reason: ReportReason
  details?: string
}

export interface CreateReportResponse {
  id?: string
  status?: 'OPEN'
  alreadyReported: boolean
}

export interface BlockUserResponse {
  blocked: boolean
  alreadyBlocked: boolean
}

export interface UnblockUserResponse {
  unblocked: boolean
}

export interface BlockedUserItem {
  id: string
  displayName: string
  avatarUrl: string | null
  createdAt: string
}

export interface BlockedUsersResponse {
  items: BlockedUserItem[]
  meta: PaginationMeta
}

export interface ModerationHiddenInfo {
  hiddenByModeration: boolean
  moderationReason: string | null
}
