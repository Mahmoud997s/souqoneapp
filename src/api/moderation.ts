import { apiClient } from './client'
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_TARGET_ID_MAX_LENGTH,
  type BlockUserResponse,
  type BlockedUsersResponse,
  type CreateReportInput,
  type CreateReportPayload,
  type CreateReportResponse,
  type UnblockUserResponse,
} from '../types/moderation.types'

export const CREATE_REPORT_ALLOWED_KEYS = [
  'targetType',
  'targetId',
  'targetModel',
  'reason',
  'details',
] as const

export const GET_BLOCKED_USERS_ALLOWED_PARAMS = ['page', 'limit'] as const

export interface GetBlockedUsersParams {
  page?: number
  limit?: number
}

/**
 * Builds a strict, `forbidNonWhitelisted: true`-compliant payload for `POST /reports`.
 * - Requires `targetModel` when `targetType === 'LISTING'`.
 * - Omits `targetModel` for non-LISTING target types (`USER`, `MESSAGE`, `REVIEW`).
 * - Trims `details` and omits it if empty.
 */
export function buildCreateReportPayload(input: CreateReportInput): CreateReportPayload {
  const targetId = input.targetId.trim().slice(0, REPORT_TARGET_ID_MAX_LENGTH)
  if (!targetId) {
    throw new Error('targetId is required')
  }

  if (input.targetType === 'LISTING' && !input.targetModel) {
    throw new Error('targetModel is required when targetType is LISTING')
  }

  const payload: CreateReportPayload = {
    targetType: input.targetType,
    targetId,
    reason: input.reason,
  }

  if (input.targetType === 'LISTING' && input.targetModel) {
    payload.targetModel = input.targetModel
  }

  const trimmedDetails = input.details?.trim()
  if (trimmedDetails) {
    payload.details = trimmedDetails.slice(0, REPORT_DETAILS_MAX_LENGTH)
  }

  return payload
}

export function buildGetBlockedUsersParams(
  params?: GetBlockedUsersParams
): Record<string, number> | undefined {
  if (!params) return undefined
  const out: Record<string, number> = {}
  if (typeof params.page === 'number' && Number.isInteger(params.page) && params.page >= 1) {
    out.page = params.page
  }
  if (typeof params.limit === 'number' && Number.isInteger(params.limit) && params.limit >= 1) {
    out.limit = Math.min(50, params.limit)
  }
  return Object.keys(out).length > 0 ? out : undefined
}

export const moderationApi = {
  createReport: (input: CreateReportInput) =>
    apiClient.post<CreateReportResponse>('/reports', buildCreateReportPayload(input), {
      skipErrorDialog: true,
    }),

  blockUser: (userId: string) =>
    apiClient.post<BlockUserResponse>(`/users/${encodeURIComponent(userId)}/block`, undefined, {
      skipErrorDialog: true,
    }),

  unblockUser: (userId: string) =>
    apiClient.delete<UnblockUserResponse>(`/users/${encodeURIComponent(userId)}/block`, {
      skipErrorDialog: true,
    }),

  getBlockedUsers: (params?: GetBlockedUsersParams) => {
    const queryParams = buildGetBlockedUsersParams(params)
    return apiClient.get<BlockedUsersResponse>(
      '/users/me/blocks',
      queryParams ? { params: queryParams, skipErrorDialog: true } : { skipErrorDialog: true }
    )
  },
}
