import { apiClient } from './client'
import { authApi } from './auth'
import { ACCEPT_TERMS_ALLOWED_KEYS, buildAcceptTermsPayload, termsApi } from './terms'
import { needsTermsAcceptance } from '../utils/termsAndContentErrors'
import type { User } from '../types/auth.types'

jest.mock('./client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
  },
}))

describe('termsApi & authApi terms contract (D-412)', () => {
  const mockPost = apiClient.post as jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('buildAcceptTermsPayload', () => {
    it('builds a strict payload containing only the trimmed version key', () => {
      const payload = buildAcceptTermsPayload('  2026-12-01  ')
      expect(payload).toEqual({ version: '2026-12-01' })
      expect(Object.keys(payload)).toEqual([...ACCEPT_TERMS_ALLOWED_KEYS])
    })

    it('throws when version is empty or whitespace', () => {
      expect(() => buildAcceptTermsPayload('')).toThrow()
      expect(() => buildAcceptTermsPayload('   ')).toThrow()
    })
  })

  describe('termsApi.acceptTerms', () => {
    it('posts to /users/me/accept-terms with strict { version } payload and skipErrorDialog', async () => {
      mockPost.mockResolvedValueOnce({
        data: {
          termsAcceptedAt: '2026-12-02T12:00:00.000Z',
          termsVersion: '2026-12-01',
          currentTermsVersion: '2026-12-01',
        },
      })

      const res = await termsApi.acceptTerms('2026-12-01')

      expect(mockPost).toHaveBeenCalledTimes(1)
      expect(mockPost).toHaveBeenCalledWith(
        '/users/me/accept-terms',
        { version: '2026-12-01' },
        { skipErrorDialog: true }
      )
      expect(res.data.termsVersion).toBe('2026-12-01')
    })

    it('rejects without calling network when version is blank', async () => {
      await expect(termsApi.acceptTerms('  ')).rejects.toThrow()
      expect(mockPost).not.toHaveBeenCalled()
    })
  })

  describe('authApi acceptTerms support', () => {
    it('sends acceptTerms: true on /auth/signup when provided', async () => {
      mockPost.mockResolvedValueOnce({ data: {} })
      await authApi.register({
        displayName: 'Ahmed Ali',
        username: 'ahmedali',
        email: 'ahmed@example.com',
        phone: '+96891234567',
        password: 'Password1',
        acceptTerms: true,
      })

      expect(mockPost).toHaveBeenCalledWith(
        '/auth/signup',
        expect.objectContaining({ acceptTerms: true })
      )
    })

    it('keeps loginGoogle backward-compatible and sends acceptTerms when specified', async () => {
      mockPost.mockResolvedValue({ data: {} })

      await authApi.loginGoogle('google-token-1')
      expect(mockPost).toHaveBeenNthCalledWith(1, '/auth/google', {
        credential: 'google-token-1',
      })

      await authApi.loginGoogle('google-token-2', true)
      expect(mockPost).toHaveBeenNthCalledWith(2, '/auth/google', {
        credential: 'google-token-2',
        acceptTerms: true,
      })
    })

    it('sends acceptTerms on /auth/apple when specified', async () => {
      mockPost.mockResolvedValueOnce({ data: {} })
      await authApi.loginApple({
        identityToken: 'apple-id-token',
        nonce: 'apple-nonce-1',
        acceptTerms: true,
      })

      expect(mockPost).toHaveBeenCalledWith(
        '/auth/apple',
        expect.objectContaining({
          identityToken: 'apple-id-token',
          nonce: 'apple-nonce-1',
          acceptTerms: true,
        })
      )
    })
  })

  describe('User type & needsTermsAcceptance (Req 2 & 7)', () => {
    it('returns false when currentTermsVersion is absent (old backend compatibility)', () => {
      const legacyUser: User = {
        id: 'u1',
        username: 'user1',
        email: 'u1@example.com',
        role: 'USER',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
      }
      expect(needsTermsAcceptance(legacyUser)).toBe(false)
      expect(needsTermsAcceptance({ ...legacyUser, currentTermsVersion: null })).toBe(false)
      expect(needsTermsAcceptance(null)).toBe(false)
    })

    it('returns true when termsVersion is null or older than currentTermsVersion', () => {
      const modUser: User = {
        id: 'u2',
        username: 'mod1',
        email: 'm1@example.com',
        role: 'MODERATOR',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        termsAcceptedAt: null,
        termsVersion: null,
        currentTermsVersion: '2026-12-01',
      }
      expect(needsTermsAcceptance(modUser)).toBe(true)
      expect(
        needsTermsAcceptance({
          ...modUser,
          termsVersion: '2026-01-01',
          currentTermsVersion: '2026-12-01',
        })
      ).toBe(true)
    })

    it('returns false when termsVersion matches currentTermsVersion', () => {
      const adminUser: User = {
        id: 'u3',
        username: 'admin1',
        email: 'a1@example.com',
        role: 'ADMIN',
        isVerified: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        termsAcceptedAt: '2026-12-01T10:00:00.000Z',
        termsVersion: '2026-12-01',
        currentTermsVersion: '2026-12-01',
      }
      expect(needsTermsAcceptance(adminUser)).toBe(false)
    })
  })
})
