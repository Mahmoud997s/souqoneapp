import { apiClient } from './client'
import { authApi } from './auth'
import type { AppleLoginPayload, RegisterDto } from '../types/auth.types'

jest.mock('./client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
  },
}))

/**
 * Exact backend DTO whitelists copied from souqone/souqOneOm @ 7718267e (D-B36):
 * - apps/api/src/auth/dto/signup.dto.ts (SignupDto)
 * - apps/api/src/auth/dto/google-auth.dto.ts (GoogleAuthDto)
 * - apps/api/src/auth/dto/apple-auth.dto.ts (AppleAuthDto)
 *
 * Backend runs ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }).
 * Unlisted keys sent outside these lists fail with 400.
 */
const BACKEND_SIGNUP_DTO_WHITELIST = [
  'email',
  'username',
  'password',
  'displayName',
  'phone',
  'country',
  'governorate',
  'city',
  'governorateId',
  'wilayaId',
  'acceptTerms',
  'ageConfirmed',
] as const

const BACKEND_GOOGLE_AUTH_DTO_WHITELIST = [
  'credential',
  'nonce',
  'acceptTerms',
  'ageConfirmed',
] as const

const BACKEND_APPLE_AUTH_DTO_WHITELIST = [
  'identityToken',
  'nonce',
  'fullName',
  'authorizationCode',
  'acceptTerms',
  'ageConfirmed',
] as const

function expectKeysSubsetOf(payload: Record<string, unknown>, whitelist: readonly string[]) {
  const allowed = new Set(whitelist)
  const sentKeys = Object.keys(payload)
  const unknownKeys = sentKeys.filter((k) => !allowed.has(k))
  expect(unknownKeys).toEqual([])
}

describe('D-417 Auth API DTO Whitelist Contract (backend main 7718267e)', () => {
  const mockPost = apiClient.post as jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    mockPost.mockResolvedValue({ data: {} })
  })

  it('register payload sends acceptTerms and ageConfirmed and only whitelisted SignupDto keys', async () => {
    const dto: RegisterDto = {
      displayName: 'سالم الحارثي',
      username: 'salemalharthi',
      email: 'salem@example.com',
      phone: '+96891234567',
      governorate: 'مسقط',
      city: 'السيب',
      governorateId: 1,
      wilayaId: 2,
      country: 'OM',
      password: 'StrongPass1',
      acceptTerms: true,
      ageConfirmed: true,
    }

    await authApi.register(dto)

    expect(mockPost).toHaveBeenCalledTimes(1)
    expect(mockPost.mock.calls[0][0]).toBe('/auth/signup')
    const sent = mockPost.mock.calls[0][1] as Record<string, unknown>
    expectKeysSubsetOf(sent, BACKEND_SIGNUP_DTO_WHITELIST)
    expect(sent.acceptTerms).toBe(true)
    expect(sent.ageConfirmed).toBe(true)
    expect(BACKEND_SIGNUP_DTO_WHITELIST).toContain('acceptTerms')
    expect(BACKEND_SIGNUP_DTO_WHITELIST).toContain('ageConfirmed')
  })

  it('loginGoogle omits acceptTerms and ageConfirmed on first attempt and sends both on consent retry within GoogleAuthDto whitelist', async () => {
    await authApi.loginGoogle('google-id-token-first')
    expect(mockPost).toHaveBeenNthCalledWith(1, '/auth/google', {
      credential: 'google-id-token-first',
    })
    const firstPayload = mockPost.mock.calls[0][1] as Record<string, unknown>
    expectKeysSubsetOf(firstPayload, BACKEND_GOOGLE_AUTH_DTO_WHITELIST)
    expect('acceptTerms' in firstPayload).toBe(false)
    expect('ageConfirmed' in firstPayload).toBe(false)

    await authApi.loginGoogle('google-id-token-retry', true, true)
    expect(mockPost).toHaveBeenNthCalledWith(2, '/auth/google', {
      credential: 'google-id-token-retry',
      acceptTerms: true,
      ageConfirmed: true,
    })
    const retryPayload = mockPost.mock.calls[1][1] as Record<string, unknown>
    expectKeysSubsetOf(retryPayload, BACKEND_GOOGLE_AUTH_DTO_WHITELIST)
    expect(Object.keys(retryPayload).sort()).toEqual(['acceptTerms', 'ageConfirmed', 'credential'])
  })

  it('loginApple omits acceptTerms and ageConfirmed on first attempt and sends both on consent retry within AppleAuthDto whitelist', async () => {
    const plainPayload: AppleLoginPayload = {
      identityToken: 'apple.jwt.token',
      nonce: 'raw-nonce-123',
      fullName: { givenName: 'سالم', familyName: 'الحارثي' },
      authorizationCode: 'apple-auth-code',
    }

    await authApi.loginApple(plainPayload)
    const firstPayload = mockPost.mock.calls[0][1] as Record<string, unknown>
    expect(mockPost.mock.calls[0][0]).toBe('/auth/apple')
    expectKeysSubsetOf(firstPayload, BACKEND_APPLE_AUTH_DTO_WHITELIST)
    expect('acceptTerms' in firstPayload).toBe(false)
    expect('ageConfirmed' in firstPayload).toBe(false)

    await authApi.loginApple({
      ...plainPayload,
      acceptTerms: true,
      ageConfirmed: true,
    })
    const retryPayload = mockPost.mock.calls[1][1] as Record<string, unknown>
    expect(mockPost.mock.calls[1][0]).toBe('/auth/apple')
    expectKeysSubsetOf(retryPayload, BACKEND_APPLE_AUTH_DTO_WHITELIST)
    expect(retryPayload.acceptTerms).toBe(true)
    expect(retryPayload.ageConfirmed).toBe(true)
    expect(Object.keys(retryPayload).sort()).toEqual([
      'acceptTerms',
      'ageConfirmed',
      'authorizationCode',
      'fullName',
      'identityToken',
      'nonce',
    ])
  })
})
