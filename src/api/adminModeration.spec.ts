import { apiClient } from './client'
import {
  CREATE_BANNED_TERM_ALLOWED_KEYS,
  GET_ADMIN_REPORTS_ALLOWED_PARAMS,
  GET_BANNED_TERMS_ALLOWED_PARAMS,
  MODERATION_REASON_ALLOWED_KEYS,
  RESOLVE_REPORT_ALLOWED_KEYS,
  adminModerationApi,
  buildCreateBannedTermPayload,
  buildGetAdminReportsParams,
  buildGetBannedTermsParams,
  buildModerationReasonPayload,
  buildResolveReportPayload,
} from './adminModeration'
import { isAdmin, isStaff } from '../utils/adminRole'
import {
  ADMIN_ERROR_MESSAGES_AR,
  getAdminModerationErrorMessage,
  isReportAlreadyResolvedError,
  validateResolveDecision,
} from '../utils/adminModerationErrors'

jest.mock('./client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
}))

describe('D-413: adminRole, adminModeration API whitelists, and error mapping', () => {
  const mockGet = apiClient.get as jest.Mock
  const mockPost = apiClient.post as jest.Mock
  const mockDelete = apiClient.delete as jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('isStaff / isAdmin role helpers (strict uppercase)', () => {
    it('accepts only exact uppercase ADMIN and MODERATOR and rejects lowercase/USER/null', () => {
      expect(isAdmin('ADMIN')).toBe(true)
      expect(isAdmin('MODERATOR')).toBe(false)
      expect(isAdmin('USER')).toBe(false)
      expect(isAdmin('admin')).toBe(false)
      expect(isAdmin('moderator')).toBe(false)
      expect(isAdmin('user')).toBe(false)
      expect(isAdmin(null)).toBe(false)
      expect(isAdmin(undefined)).toBe(false)

      expect(isStaff('ADMIN')).toBe(true)
      expect(isStaff('MODERATOR')).toBe(true)
      expect(isStaff('USER')).toBe(false)
      expect(isStaff('admin')).toBe(false)
      expect(isStaff('moderator')).toBe(false)
      expect(isStaff('user')).toBe(false)
      expect(isStaff('')).toBe(false)
    })
  })

  describe('Strict DTO whitelists (forbidNonWhitelisted)', () => {
    it('buildGetAdminReportsParams keeps only whitelisted query keys and clamps limit to 50', () => {
      const dirty = {
        status: 'OPEN',
        targetType: 'LISTING',
        page: 2,
        limit: 99,
        extraKey: 'blocked',
      } as unknown as Parameters<typeof buildGetAdminReportsParams>[0]

      const params = buildGetAdminReportsParams(dirty)
      expect(params).toEqual({
        status: 'OPEN',
        targetType: 'LISTING',
        page: 2,
        limit: 50,
      })
      for (const key of Object.keys(params ?? {})) {
        expect(GET_ADMIN_REPORTS_ALLOWED_PARAMS).toContain(key)
      }
    })

    it('buildResolveReportPayload requires suspendDays 1..365 for SUSPEND_OWNER and forbids it for other actions', () => {
      const dirtySuspend = {
        action: 'SUSPEND_OWNER',
        note: '  مخالفة متكررة  ',
        suspendDays: 14,
        extraField: 'nope',
      } as unknown as Parameters<typeof buildResolveReportPayload>[0]

      const suspendPayload = buildResolveReportPayload(dirtySuspend)
      expect(suspendPayload).toEqual({
        action: 'SUSPEND_OWNER',
        note: 'مخالفة متكررة',
        suspendDays: 14,
      })
      for (const key of Object.keys(suspendPayload)) {
        expect(RESOLVE_REPORT_ALLOWED_KEYS).toContain(key)
      }

      const dismissPayload = buildResolveReportPayload({
        action: 'DISMISS',
        note: 'لا توجد مخالفة',
      })
      expect(dismissPayload).toEqual({
        action: 'DISMISS',
        note: 'لا توجد مخالفة',
      })
      expect('suspendDays' in dismissPayload).toBe(false)

      expect(() =>
        buildResolveReportPayload({ action: 'SUSPEND_OWNER', note: 'سبب' })
      ).toThrow('SUSPEND_DAYS_REQUIRED')
      expect(() =>
        buildResolveReportPayload({ action: 'SUSPEND_OWNER', note: 'سبب', suspendDays: 0 })
      ).toThrow('SUSPEND_DAYS_REQUIRED')
      expect(() =>
        buildResolveReportPayload({ action: 'SUSPEND_OWNER', note: 'سبب', suspendDays: 366 })
      ).toThrow('SUSPEND_DAYS_REQUIRED')
      expect(() =>
        buildResolveReportPayload({ action: 'HIDE_TARGET', note: 'سبب', suspendDays: 7 })
      ).toThrow('SUSPEND_DAYS_NOT_ALLOWED')
      expect(() =>
        buildResolveReportPayload({ action: 'BAN_OWNER', note: 'سبب', suspendDays: 7 })
      ).toThrow('SUSPEND_DAYS_NOT_ALLOWED')
      expect(() =>
        buildResolveReportPayload({ action: 'DISMISS', note: '   ' })
      ).toThrow()
    })

    it('buildModerationReasonPayload keeps only { reason } and validates 1..300 chars', () => {
      const dirty = {
        reason: '  محتوى مخالف  ',
        extra: true,
      } as unknown as Parameters<typeof buildModerationReasonPayload>[0]

      const payload = buildModerationReasonPayload(dirty)
      expect(payload).toEqual({ reason: 'محتوى مخالف' })
      expect(Object.keys(payload)).toEqual([...MODERATION_REASON_ALLOWED_KEYS])

      expect(() => buildModerationReasonPayload({ reason: '' })).toThrow()
      expect(() => buildModerationReasonPayload({ reason: 'a'.repeat(301) })).toThrow()
    })

    it('buildGetBannedTermsParams and buildCreateBannedTermPayload enforce exact whitelists with fake test terms', () => {
      const dirtyQuery = {
        severity: 'BLOCK',
        page: 1,
        limit: 200,
        sneaky: 'x',
      } as unknown as Parameters<typeof buildGetBannedTermsParams>[0]

      const params = buildGetBannedTermsParams(dirtyQuery)
      expect(params).toEqual({ severity: 'BLOCK', page: 1, limit: 100 })
      for (const key of Object.keys(params ?? {})) {
        expect(GET_BANNED_TERMS_ALLOWED_PARAMS).toContain(key)
      }

      const dirtyCreate = {
        term: '  test-term-a  ',
        severity: 'FLAG',
        extra: 'strip',
      } as unknown as Parameters<typeof buildCreateBannedTermPayload>[0]

      const createPayload = buildCreateBannedTermPayload(dirtyCreate)
      expect(createPayload).toEqual({ term: 'test-term-a', severity: 'FLAG' })
      expect(Object.keys(createPayload)).toEqual([...CREATE_BANNED_TERM_ALLOWED_KEYS])
      expect(() => buildCreateBannedTermPayload({ term: '   ', severity: 'BLOCK' })).toThrow(
        'INVALID_BANNED_TERM'
      )
    })
  })

  describe('adminModerationApi endpoint paths and methods', () => {
    it('calls all 12 admin moderation endpoints with exact URLs and skipErrorDialog', async () => {
      mockGet.mockResolvedValue({ data: {} })
      mockPost.mockResolvedValue({ data: {} })
      mockDelete.mockResolvedValue({ data: {} })

      await adminModerationApi.getOpenCount()
      expect(mockGet).toHaveBeenCalledWith('/admin/reports/open-count', { skipErrorDialog: true })

      await adminModerationApi.listReports({ status: 'OPEN', targetType: 'REVIEW', page: 1, limit: 20 })
      expect(mockGet).toHaveBeenCalledWith('/admin/reports', {
        params: { status: 'OPEN', targetType: 'REVIEW', page: 1, limit: 20 },
        skipErrorDialog: true,
      })

      await adminModerationApi.getReportDetail('rep-1')
      expect(mockGet).toHaveBeenCalledWith('/admin/reports/rep-1', { skipErrorDialog: true })

      await adminModerationApi.resolveReport('rep-1', {
        action: 'SUSPEND_OWNER',
        note: 'مخالفة',
        suspendDays: 7,
      })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/reports/rep-1/resolve',
        { action: 'SUSPEND_OWNER', note: 'مخالفة', suspendDays: 7 },
        { skipErrorDialog: true }
      )

      await adminModerationApi.hideListing('busListing', 'bus-1', { reason: 'مخالفة' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/listings/busListing/bus-1/hide',
        { reason: 'مخالفة' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.restoreListing('carService', 'srv-1', { reason: 'تمت المراجعة' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/listings/carService/srv-1/restore',
        { reason: 'تمت المراجعة' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.hideMessage('msg-1', { reason: 'إساءة' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/messages/msg-1/hide',
        { reason: 'إساءة' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.hideReview('rev-1', { reason: 'مخالفة' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/reviews/rev-1/hide',
        { reason: 'مخالفة' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.restoreReview('rev-1', { reason: 'سليم' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/reviews/rev-1/restore',
        { reason: 'سليم' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.listBannedTerms({ severity: 'BLOCK', page: 1, limit: 50 })
      expect(mockGet).toHaveBeenCalledWith('/admin/banned-terms', {
        params: { severity: 'BLOCK', page: 1, limit: 50 },
        skipErrorDialog: true,
      })

      await adminModerationApi.createBannedTerm({ term: 'test-term-a', severity: 'BLOCK' })
      expect(mockPost).toHaveBeenCalledWith(
        '/admin/banned-terms',
        { term: 'test-term-a', severity: 'BLOCK' },
        { skipErrorDialog: true }
      )

      await adminModerationApi.deleteBannedTerm('bt-1')
      expect(mockDelete).toHaveBeenCalledWith('/admin/banned-terms/bt-1', { skipErrorDialog: true })
    })

    it('rejects invalid listing model before making any network request', async () => {
      await expect(
        adminModerationApi.hideListing('invalidModel' as unknown as 'listing', 'id-1', {
          reason: 'سبب',
        })
      ).rejects.toThrow('INVALID_LISTING_MODEL')
      expect(mockPost).not.toHaveBeenCalled()
    })
  })

  describe('Error code mapping and validateResolveDecision', () => {
    it('maps every backend admin moderation error code to clear Arabic messages', () => {
      const makeErr = (status: number, code?: string) => ({
        response: { status, data: code ? { code } : {} },
      })

      expect(getAdminModerationErrorMessage(makeErr(403, 'ADMIN_ONLY_ACTION'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.ADMIN_ONLY_ACTION
      )
      expect(getAdminModerationErrorMessage(makeErr(403))).toBe(
        ADMIN_ERROR_MESSAGES_AR.FORBIDDEN
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'SUSPEND_DAYS_REQUIRED'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_REQUIRED
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'SUSPEND_DAYS_NOT_ALLOWED'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_NOT_ALLOWED
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'INVALID_ACTION_FOR_TARGET'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.INVALID_ACTION_FOR_TARGET
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'TARGET_OWNER_MISSING'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.TARGET_OWNER_MISSING
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'INVALID_LISTING_MODEL'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.INVALID_LISTING_MODEL
      )
      expect(getAdminModerationErrorMessage(makeErr(400, 'INVALID_BANNED_TERM'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.INVALID_BANNED_TERM
      )
      expect(getAdminModerationErrorMessage(makeErr(409, 'REPORT_ALREADY_RESOLVED'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.REPORT_ALREADY_RESOLVED
      )
      expect(isReportAlreadyResolvedError(makeErr(409, 'REPORT_ALREADY_RESOLVED'))).toBe(true)
      expect(getAdminModerationErrorMessage(makeErr(409, 'BANNED_TERM_EXISTS'))).toBe(
        ADMIN_ERROR_MESSAGES_AR.BANNED_TERM_EXISTS
      )
      expect(getAdminModerationErrorMessage(makeErr(404))).toBe(
        ADMIN_ERROR_MESSAGES_AR.NOT_FOUND
      )
      expect(getAdminModerationErrorMessage(makeErr(429))).toBe(
        ADMIN_ERROR_MESSAGES_AR.RATE_LIMITED
      )
    })

    it('validates SUSPEND_OWNER days (1..365), required note, and ADMIN-only BAN_OWNER', () => {
      expect(
        validateResolveDecision({
          action: 'SUSPEND_OWNER',
          note: 'سبب',
          suspendDaysText: '',
          role: 'MODERATOR',
        }).suspendDaysError
      ).toBe(ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_REQUIRED)

      expect(
        validateResolveDecision({
          action: 'SUSPEND_OWNER',
          note: 'سبب',
          suspendDaysText: '400',
          role: 'ADMIN',
        }).suspendDaysError
      ).toBe(ADMIN_ERROR_MESSAGES_AR.SUSPEND_DAYS_REQUIRED)

      expect(
        validateResolveDecision({
          action: 'BAN_OWNER',
          note: 'سبب',
          suspendDaysText: '',
          role: 'MODERATOR',
        }).actionError
      ).toBe(ADMIN_ERROR_MESSAGES_AR.ADMIN_ONLY_ACTION)

      const valid = validateResolveDecision({
        action: 'SUSPEND_OWNER',
        note: 'مخالفة واضحة',
        suspendDaysText: '14',
        role: 'MODERATOR',
      })
      expect(valid.isValid).toBe(true)
      expect(valid.parsedSuspendDays).toBe(14)
    })
  })
})
