/**
 * Pure authentication payload builders and typed HTTP error extraction (D-419 Addendums A3 & E2).
 * Produces byte-for-byte identical payloads to the pre-redesign inline auth screen expressions.
 */

import { AUTH_VALIDATION_MESSAGES } from '../../../constants/authMessages'
import type {
  AppleLoginPayload,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from '../../../types/auth.types'
import { normalizeEmail } from '../../../utils/authValidation'
import { normalizeDigits } from '../../../utils/digits'

export interface RegisterPayloadFormInput {
  displayName: string
  username: string
  email: string
  phone: string
  govLabel?: string
  wilayaLabel?: string
  governorateId?: number | null
  wilayaId?: number | null
  password: string
}

export interface ResetPasswordFormInput {
  email: string
  code: string
  password: string
}

export function buildLoginPayload(input: { email: string; password: string }): LoginDto {
  return {
    email: normalizeEmail(input.email),
    password: input.password,
  }
}

export function buildRegisterPayload(input: RegisterPayloadFormInput): RegisterDto {
  const cleanEmail = normalizeEmail(input.email)
  const cleanUsername = input.username.trim().toLowerCase()
  const cleanPhone = normalizeDigits(input.phone).trim().replace(/\D/g, '')

  return {
    displayName: input.displayName.trim(),
    username: cleanUsername,
    email: cleanEmail,
    phone: `+968${cleanPhone}`,
    governorate: input.govLabel || undefined,
    city: input.wilayaLabel || undefined,
    governorateId: input.governorateId ?? undefined,
    wilayaId: input.wilayaId ?? undefined,
    country: 'OM',
    password: input.password,
    acceptTerms: true,
    ageConfirmed: true,
  }
}

export function buildForgotPasswordEmail(email: string): string {
  return normalizeEmail(email)
}

export function buildResetPasswordPayload(input: ResetPasswordFormInput): ResetPasswordDto {
  return {
    email: normalizeEmail(input.email),
    code: normalizeDigits(input.code).trim(),
    newPassword: input.password,
  }
}

export function buildVerifyEmailCode(otpDigits: readonly string[]): string {
  return otpDigits.join('')
}

export function buildAppleConsentRetryPayload(payload: AppleLoginPayload): AppleLoginPayload {
  return {
    ...payload,
    acceptTerms: true,
    ageConfirmed: true,
  }
}

interface HttpErrorShape {
  message?: unknown
  response?: {
    status?: unknown
    data?: {
      code?: unknown
      message?: unknown
      suspendedUntil?: unknown
    }
  }
}

export interface ExtractedAuthHttpError {
  status?: number
  code?: string
  suspendedUntil?: string
  rawServerMessage?: string
  rawClientMessage?: string
}

export const HAS_ARABIC_TEXT = /[\u0600-\u06FF]/

/**
 * Extracts HTTP status, code, suspension date, and message safely from `unknown` errors
 * without any `any` casts (Addendum A3).
 */
export function extractAuthHttpError(err: unknown): ExtractedAuthHttpError {
  if (!err || typeof err !== 'object') {
    return {}
  }

  const shape = err as HttpErrorShape
  const status = typeof shape.response?.status === 'number' ? shape.response.status : undefined
  const data = shape.response?.data
  const code = typeof data?.code === 'string' ? data.code : undefined
  const suspendedUntil = typeof data?.suspendedUntil === 'string' ? data.suspendedUntil : undefined

  let rawServerMessage: string | undefined
  if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    rawServerMessage = data.message.trim()
  } else if (Array.isArray(data?.message)) {
    const first = data.message.find((item) => typeof item === 'string' && item.trim().length > 0)
    if (typeof first === 'string') {
      rawServerMessage = first.trim()
    }
  }

  const rawClientMessage =
    typeof shape.message === 'string' && shape.message.trim().length > 0
      ? shape.message.trim()
      : undefined

  return {
    status,
    code,
    suspendedUntil,
    rawServerMessage,
    rawClientMessage,
  }
}

/**
 * Returns a user-safe formal Arabic message from an auth API error.
 * Preserves Arabic backend messages; never leaks raw English/network error strings to users (Addendum E4).
 */
export function resolveSafeAuthErrorMessage(
  err: unknown,
  fallback: string = AUTH_VALIDATION_MESSAGES.genericError
): string {
  const { rawServerMessage, rawClientMessage } = extractAuthHttpError(err)
  if (rawServerMessage && HAS_ARABIC_TEXT.test(rawServerMessage)) {
    return rawServerMessage
  }
  if (rawClientMessage && HAS_ARABIC_TEXT.test(rawClientMessage)) {
    return rawClientMessage
  }
  return fallback
}
