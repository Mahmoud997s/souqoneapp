import { apiClient } from './client'

export const ACCEPT_TERMS_ALLOWED_KEYS = ['version'] as const

export interface AcceptTermsPayload {
  version: string
}

export interface AcceptTermsResponse {
  termsAcceptedAt: string
  termsVersion: string
  currentTermsVersion: string
}

/**
 * Builds a strict `forbidNonWhitelisted: true`-compliant payload for
 * `POST /users/me/accept-terms`.
 */
export function buildAcceptTermsPayload(version: string): AcceptTermsPayload {
  const trimmed = version.trim()
  if (!trimmed) {
    throw new Error('terms version is required')
  }
  return { version: trimmed }
}

export const termsApi = {
  acceptTerms: async (version: string) =>
    apiClient.post<AcceptTermsResponse>(
      '/users/me/accept-terms',
      buildAcceptTermsPayload(version),
      { skipErrorDialog: true }
    ),
}
