import { useQuery, type QueryClient } from '@tanstack/react-query'
import { adminModerationApi } from '../api/adminModeration'
import type {
  AdminReportStatus,
  BannedTermSeverity,
} from '../types/adminModeration.types'
import type { ReportTargetType } from '../types/moderation.types'

export const ADMIN_OPEN_COUNT_KEY = ['admin-reports-open-count'] as const
export const ADMIN_REPORTS_KEY = ['admin-reports'] as const
export const ADMIN_REPORT_DETAIL_KEY = (id: string) => ['admin-report-detail', id] as const
export const ADMIN_BANNED_TERMS_KEY = ['admin-banned-terms'] as const

export function useAdminOpenReportCount(enabled: boolean) {
  return useQuery({
    queryKey: ADMIN_OPEN_COUNT_KEY,
    queryFn: async () => {
      const res = await adminModerationApi.getOpenCount()
      return res.data.openCount ?? 0
    },
    enabled,
    staleTime: 30_000,
    retry: false,
  })
}

export function useAdminReportsList(params: {
  status: AdminReportStatus
  targetType?: ReportTargetType
  page: number
  limit?: number
  enabled: boolean
}) {
  const { status, targetType, page, limit = 20, enabled } = params
  return useQuery({
    queryKey: [...ADMIN_REPORTS_KEY, status, targetType ?? 'ALL', page, limit],
    queryFn: async () => {
      const res = await adminModerationApi.listReports({
        status,
        targetType,
        page,
        limit,
      })
      return res.data
    },
    enabled,
    retry: false,
  })
}

export function useAdminReportDetail(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ADMIN_REPORT_DETAIL_KEY(id ?? ''),
    queryFn: async () => {
      const res = await adminModerationApi.getReportDetail(id!)
      return res.data
    },
    enabled: Boolean(enabled && id),
    retry: false,
  })
}

export function useAdminBannedTermsList(params: {
  severity?: BannedTermSeverity
  page: number
  limit?: number
  enabled: boolean
}) {
  const { severity, page, limit = 50, enabled } = params
  return useQuery({
    queryKey: [...ADMIN_BANNED_TERMS_KEY, severity ?? 'ALL', page, limit],
    queryFn: async () => {
      const res = await adminModerationApi.listBannedTerms({
        severity,
        page,
        limit,
      })
      return res.data
    },
    enabled,
    retry: false,
  })
}

export function invalidateAdminReportQueries(
  queryClient: QueryClient,
  reportId?: string
): void {
  void queryClient.invalidateQueries({ queryKey: ADMIN_OPEN_COUNT_KEY })
  void queryClient.invalidateQueries({ queryKey: ADMIN_REPORTS_KEY })
  if (reportId) {
    void queryClient.invalidateQueries({ queryKey: ADMIN_REPORT_DETAIL_KEY(reportId) })
  }
}
