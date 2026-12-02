import {
  CREATE_REPORT_ALLOWED_KEYS,
  GET_BLOCKED_USERS_ALLOWED_PARAMS,
  buildCreateReportPayload,
  buildGetBlockedUsersParams,
  moderationApi,
} from './moderation'
import { apiClient } from './client'
import {
  USER_BLOCKED_MESSAGE_AR,
  extractModerationHiddenInfo,
  getBlockErrorMessage,
  getReportErrorMessage,
  isUserBlockedError,
} from '../utils/moderationErrors'

jest.mock('./client', () => ({
  apiClient: {
    post: jest.fn(),
    delete: jest.fn(),
    get: jest.fn(),
  },
}))

const mockedApiClient = jest.mocked(apiClient)

describe('D-411 moderation API contract & strict DTO whitelisting', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('builds LISTING report payload with ONLY whitelisted keys and required targetModel', () => {
    const payload = buildCreateReportPayload({
      targetType: 'LISTING',
      targetId: '  car-123  ',
      targetModel: 'listing',
      reason: 'SCAM',
      details: '  سعر وهمي  ',
    })

    expect(payload).toEqual({
      targetType: 'LISTING',
      targetId: 'car-123',
      targetModel: 'listing',
      reason: 'SCAM',
      details: 'سعر وهمي',
    })
    for (const key of Object.keys(payload)) {
      expect((CREATE_REPORT_ALLOWED_KEYS as readonly string[]).includes(key)).toBe(true)
    }
  })

  it('throws when targetType is LISTING and targetModel is missing', () => {
    expect(() =>
      buildCreateReportPayload({
        targetType: 'LISTING',
        targetId: 'car-1',
        reason: 'SCAM',
      })
    ).toThrow('targetModel is required')
  })

  it('omits targetModel for USER, MESSAGE, and REVIEW even if passed accidentally', () => {
    const userPayload = buildCreateReportPayload({
      targetType: 'USER',
      targetId: 'user-9',
      targetModel: 'listing',
      reason: 'HARASSMENT',
    })
    expect('targetModel' in userPayload).toBe(false)
    expect(userPayload).toEqual({
      targetType: 'USER',
      targetId: 'user-9',
      reason: 'HARASSMENT',
    })

    const msgPayload = buildCreateReportPayload({
      targetType: 'MESSAGE',
      targetId: 'msg-4',
      reason: 'OFFENSIVE',
      details: '   ',
    })
    expect('targetModel' in msgPayload).toBe(false)
    expect('details' in msgPayload).toBe(false)

    const reviewPayload = buildCreateReportPayload({
      targetType: 'REVIEW',
      targetId: 'rev-7',
      reason: 'WRONG_INFO',
    })
    expect('targetModel' in reviewPayload).toBe(false)
  })

  it('caps details at 500 characters and targetId at 100 characters', () => {
    const longDetails = 'أ'.repeat(650)
    const longId = 'x'.repeat(140)
    const payload = buildCreateReportPayload({
      targetType: 'USER',
      targetId: longId,
      reason: 'OTHER',
      details: longDetails,
    })
    expect(payload.targetId.length).toBe(100)
    expect(payload.details?.length).toBe(500)
  })

  it('calls exact backend paths and methods for reports and blocks with skipErrorDialog', async () => {
    mockedApiClient.post.mockResolvedValue({ data: { id: 'rep-1', status: 'OPEN', alreadyReported: false } })
    mockedApiClient.delete.mockResolvedValue({ data: { unblocked: true } })
    mockedApiClient.get.mockResolvedValue({
      data: { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0 } },
    })

    await moderationApi.createReport({
      targetType: 'LISTING',
      targetId: 'bus-1',
      targetModel: 'busListing',
      reason: 'PROHIBITED_ITEM',
    })
    expect(mockedApiClient.post).toHaveBeenCalledWith(
      '/reports',
      {
        targetType: 'LISTING',
        targetId: 'bus-1',
        targetModel: 'busListing',
        reason: 'PROHIBITED_ITEM',
      },
      { skipErrorDialog: true }
    )

    await moderationApi.blockUser('seller-77')
    expect(mockedApiClient.post).toHaveBeenCalledWith(
      '/users/seller-77/block',
      undefined,
      { skipErrorDialog: true }
    )

    await moderationApi.unblockUser('seller-77')
    expect(mockedApiClient.delete).toHaveBeenCalledWith(
      '/users/seller-77/block',
      { skipErrorDialog: true }
    )

    await moderationApi.getBlockedUsers({ page: 2, limit: 20 })
    expect(mockedApiClient.get).toHaveBeenCalledWith('/users/me/blocks', {
      params: { page: 2, limit: 20 },
      skipErrorDialog: true,
    })
  })

  it('whitelists getBlockedUsers query params and clamps limit to 50', () => {
    const params = buildGetBlockedUsersParams({ page: 1, limit: 99 })
    expect(params).toEqual({ page: 1, limit: 50 })
    for (const key of Object.keys(params ?? {})) {
      expect((GET_BLOCKED_USERS_ALLOWED_PARAMS as readonly string[]).includes(key)).toBe(true)
    }
    expect(buildGetBlockedUsersParams({ page: 0, limit: -5 })).toBeUndefined()
  })

  it('maps moderation error codes accurately and detects 403 USER_BLOCKED', () => {
    expect(isUserBlockedError({ response: { status: 403, data: { code: 'USER_BLOCKED' } } })).toBe(true)
    expect(isUserBlockedError({ response: { status: 403, data: { code: 'OTHER' } } })).toBe(false)
    expect(isUserBlockedError({ response: { status: 400, data: { code: 'USER_BLOCKED' } } })).toBe(false)
    expect(USER_BLOCKED_MESSAGE_AR).toContain('حظر')

    expect(getReportErrorMessage({ response: { status: 400, data: { code: 'SELF_REPORT' } } })).toContain('محتواك')
    expect(getReportErrorMessage({ response: { status: 429, data: { code: 'REPORT_LIMIT' } } })).toContain('الحد المسموح')
    expect(getReportErrorMessage({ response: { status: 404 } })).toBe('المحتوى لم يعد متاحاً')
    expect(getReportErrorMessage({ code: 'ERR_NETWORK' })).toContain('الإنترنت')

    expect(getBlockErrorMessage({ response: { status: 400, data: { code: 'SELF_BLOCK' } } }, 'block')).toContain('حسابك')
    expect(getBlockErrorMessage({ response: { status: 400, data: { code: 'BLOCK_LIMIT' } } }, 'block')).toContain('الأقصى')
  })

  it('extracts hiddenByModeration and moderationReason safely from raw objects', () => {
    expect(extractModerationHiddenInfo({ hiddenByModeration: true, moderationReason: 'مخالفة الشروط' })).toEqual({
      hiddenByModeration: true,
      moderationReason: 'مخالفة الشروط',
    })
    expect(extractModerationHiddenInfo({ hiddenByModeration: false, moderationReason: 'ignored' })).toEqual({
      hiddenByModeration: false,
      moderationReason: 'ignored',
    })
    expect(extractModerationHiddenInfo(null)).toEqual({
      hiddenByModeration: false,
      moderationReason: null,
    })
  })
})
