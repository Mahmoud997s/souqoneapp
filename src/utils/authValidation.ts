/**
 * SouqOne — Pure Authentication Form Validation Suite
 * Aligned with Add Listing validation architecture and backend auth DTO constraints (D-419 Addendum E).
 */

import { AUTH_VALIDATION_MESSAGES } from '../constants/authMessages'
import { normalizeDigits } from './digits'

export interface ValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

export interface LoginValidationInput {
  email: string
  password: string
}

export interface RegisterValidationInput {
  displayName: string
  username: string
  email: string
  phone: string
  password: string
  confirmPassword?: string
}

export interface ResetPasswordValidationInput {
  email?: string
  code?: string
  tokenOrOtp?: string
  password?: string
  newPassword?: string
  confirmPassword?: string
}

export const AUTH_FIELD_LIMITS = {
  displayNameMin: 2,
  displayNameMax: 50,
  usernameMin: 3,
  usernameMax: 30,
  emailMax: 254,
  phoneOmaniLength: 8,
  passwordMin: 8,
  passwordMaxBytes: 72,
  otpLength: 6,
} as const

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OMANI_PHONE_REGEX = /^(7|9)\d{7}$/
const USERNAME_REGEX = /^[a-z0-9_.]{3,30}$/
const FORBIDDEN_DISPLAY_NAME_CHARS = /[<>]/

export const SERVER_EMAIL_ERROR = AUTH_VALIDATION_MESSAGES.emailInvalid

/**
 * Computes exact UTF-8 byte length without Node Buffer or TextEncoder (Hermes-safe).
 * Matches backend `@MaxBytes(72)` validation for bcrypt passwords (Arabic chars use 2 bytes).
 */
export function getUtf8ByteLength(value: string): number {
  let bytes = 0
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    if (code <= 0x7f) {
      bytes += 1
    } else if (code <= 0x7ff) {
      bytes += 2
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4
        i += 1
      } else {
        bytes += 3
      }
    } else {
      bytes += 3
    }
  }
  return bytes
}

/**
 * Unicode category \p{Cf} explicit code point ranges fallback for Hermes.
 * Generated algorithmically in Node.js by scanning Unicode code points 0..0x10FFFF against /\p{Cf}/u.
 */
export const UNICODE_CF_FALLBACK_PATTERN =
  '[\\u00AD\\u0600-\\u0605\\u061C\\u06DD\\u070F\\u0890-\\u0891\\u08E2\\u180E\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2064\\u2066-\\u206F\\uFEFF\\uFFF9-\\uFFFB\\u{110BD}\\u{110CD}\\u{13430}-\\u{1343F}\\u{1BCA0}-\\u{1BCA3}\\u{1D173}-\\u{1D17A}\\u{E0001}\\u{E0020}-\\u{E007F}]'

/**
 * Creates the Unicode Cf stripping regex.
 * Tries dynamic \p{Cf} first; falls back safely to explicit code point ranges.
 */
export function createUnicodeCfRegex(forceFallback = false): RegExp {
  if (!forceFallback) {
    try {
      return new RegExp('\\p{Cf}', 'gu')
    } catch {
      // Fallback if Hermes engine does not support \p{Cf}
    }
  }
  return new RegExp(UNICODE_CF_FALLBACK_PATTERN, 'gu')
}

const UNICODE_CF_REGEX = createUnicodeCfRegex()

/**
 * Normalizes email:
 * 1. Strips all Unicode category Cf formatting marks (BiDi, ZWSP, BOM, etc.).
 * 2. Trims whitespace (including non-breaking spaces U+00A0).
 * 3. Converts to lowercase.
 */
export function normalizeEmail(raw: string | null | undefined, forceFallback = false): string {
  if (typeof raw !== 'string') return ''
  const pattern = forceFallback ? createUnicodeCfRegex(true) : UNICODE_CF_REGEX
  return raw.replace(new RegExp(pattern.source, pattern.flags), '').trim().toLowerCase()
}

/**
 * Checks whether an already normalized email is strictly valid:
 * 1. Non-empty and <= 254 characters (RFC 5321 limit).
 * 2. ASCII characters only (rejects Arabic/non-ASCII letters).
 * 3. Matches standard email format.
 */
export function isValidNormalizedEmail(cleanEmail: string): boolean {
  if (typeof cleanEmail !== 'string') return false
  if (!cleanEmail || cleanEmail.length > AUTH_FIELD_LIMITS.emailMax) return false
  if (/[^\x20-\x7E]/.test(cleanEmail)) return false
  return EMAIL_REGEX.test(cleanEmail)
}

/**
 * Normalizes digits and strips non-numeric characters for phone inspection.
 * Automatically handles and strips Omani country codes (+968 or 00968).
 */
export function normalizeOmaniPhoneDigits(rawPhone: string | null | undefined): string {
  let digits = normalizeDigits(rawPhone || '').trim().replace(/\D/g, '')
  if (digits.startsWith('00968') && digits.length === 13) {
    digits = digits.slice(5)
  } else if (digits.startsWith('968') && digits.length === 11) {
    digits = digits.slice(3)
  }
  return digits
}

/**
 * Checks if a given raw or normalized phone string conforms to Omani 8-digit mobile number starting with 7 or 9.
 */
export function isValidOmaniPhone(rawPhone: string | null | undefined): boolean {
  const phoneClean = normalizeOmaniPhoneDigits(rawPhone)
  return OMANI_PHONE_REGEX.test(phoneClean)
}

function validatePasswordPolicy(pw: string, emptyMessage: string): string | undefined {
  if (!pw) return emptyMessage
  if (pw.length < AUTH_FIELD_LIMITS.passwordMin) {
    return AUTH_VALIDATION_MESSAGES.passwordTooShort
  }
  if (getUtf8ByteLength(pw) > AUTH_FIELD_LIMITS.passwordMaxBytes) {
    return AUTH_VALIDATION_MESSAGES.passwordTooLong
  }
  if (!/[A-Z]/.test(pw) || !/[0-9]/.test(pw)) {
    return AUTH_VALIDATION_MESSAGES.passwordPolicy
  }
  return undefined
}

/**
 * Validates Login Form
 */
export function validateLogin(input: LoginValidationInput): ValidationResult {
  const errors: Record<string, string> = {}

  const cleanEmail = normalizeEmail(input.email)
  const rawTrimmed = (input.email || '').trim()

  if (!rawTrimmed) {
    errors.email = AUTH_VALIDATION_MESSAGES.emailEmpty
  } else if (!isValidNormalizedEmail(cleanEmail)) {
    errors.email = SERVER_EMAIL_ERROR
  }

  if (!input.password) {
    errors.password = AUTH_VALIDATION_MESSAGES.passwordEmpty
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validates Registration Form
 */
export function validateRegister(input: RegisterValidationInput): ValidationResult {
  const errors: Record<string, string> = {}

  // 1. Full Name
  const nameTrimmed = (input.displayName || '').trim()
  if (!nameTrimmed) {
    errors.displayName = AUTH_VALIDATION_MESSAGES.nameEmpty
  } else if (nameTrimmed.length < AUTH_FIELD_LIMITS.displayNameMin) {
    errors.displayName = AUTH_VALIDATION_MESSAGES.nameTooShort
  } else if (nameTrimmed.length > AUTH_FIELD_LIMITS.displayNameMax) {
    errors.displayName = AUTH_VALIDATION_MESSAGES.nameTooLong
  } else if (FORBIDDEN_DISPLAY_NAME_CHARS.test(nameTrimmed)) {
    errors.displayName = AUTH_VALIDATION_MESSAGES.nameForbiddenChars
  }

  // 2. Username
  const usernameClean = (input.username || '').trim().toLowerCase()
  if (!usernameClean) {
    errors.username = AUTH_VALIDATION_MESSAGES.usernameEmpty
  } else if (!USERNAME_REGEX.test(usernameClean)) {
    errors.username = AUTH_VALIDATION_MESSAGES.usernameInvalid
  }

  // 3. Email
  const cleanEmail = normalizeEmail(input.email)
  const rawEmailTrimmed = (input.email || '').trim()
  if (!rawEmailTrimmed) {
    errors.email = AUTH_VALIDATION_MESSAGES.emailEmpty
  } else if (!isValidNormalizedEmail(cleanEmail)) {
    errors.email = SERVER_EMAIL_ERROR
  }

  // 4. Omani Phone (+968)
  const phoneClean = normalizeDigits(input.phone || '').trim().replace(/\D/g, '')
  if (!phoneClean) {
    errors.phone = AUTH_VALIDATION_MESSAGES.phoneEmpty
  } else if (!OMANI_PHONE_REGEX.test(phoneClean)) {
    errors.phone = AUTH_VALIDATION_MESSAGES.phoneInvalid
  }

  // 5. Password (never trimmed)
  const pw = input.password || ''
  const pwError = validatePasswordPolicy(pw, AUTH_VALIDATION_MESSAGES.passwordEmpty)
  if (pwError) {
    errors.password = pwError
  }

  // 6. Confirm Password
  if (!input.confirmPassword) {
    errors.confirmPassword = AUTH_VALIDATION_MESSAGES.confirmEmpty
  } else if (pw !== input.confirmPassword) {
    errors.confirmPassword = AUTH_VALIDATION_MESSAGES.passwordMismatch
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validates Forgot Password Form
 */
export function validateForgotPassword(email: string): ValidationResult {
  const errors: Record<string, string> = {}
  const cleanEmail = normalizeEmail(email)
  const rawEmailTrimmed = (email || '').trim()

  if (!rawEmailTrimmed) {
    errors.email = AUTH_VALIDATION_MESSAGES.forgotEmailEmpty
  } else if (!isValidNormalizedEmail(cleanEmail)) {
    errors.email = SERVER_EMAIL_ERROR
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validates Reset Password Form
 */
export function validateResetPassword(input: ResetPasswordValidationInput): ValidationResult {
  const errors: Record<string, string> = {}

  if (input.email !== undefined) {
    const cleanEmail = normalizeEmail(input.email)
    const rawEmailTrimmed = (input.email || '').trim()
    if (!rawEmailTrimmed) {
      errors.email = AUTH_VALIDATION_MESSAGES.emailEmpty
    } else if (!isValidNormalizedEmail(cleanEmail)) {
      errors.email = SERVER_EMAIL_ERROR
    }
  }

  const tokenClean = normalizeDigits(input.code || input.tokenOrOtp || '').trim()
  if (!tokenClean) {
    errors.code = AUTH_VALIDATION_MESSAGES.codeEmpty
  } else if (!/^\d{6}$/.test(tokenClean)) {
    errors.code = AUTH_VALIDATION_MESSAGES.codeInvalid
  }

  const pw = input.password || input.newPassword || ''
  const pwError = validatePasswordPolicy(pw, AUTH_VALIDATION_MESSAGES.newPasswordEmpty)
  if (pwError) {
    errors.password = pwError
  }

  if (!input.confirmPassword) {
    errors.confirm = AUTH_VALIDATION_MESSAGES.confirmEmpty
  } else if (pw !== input.confirmPassword) {
    errors.confirm = AUTH_VALIDATION_MESSAGES.passwordMismatch
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validates OTP 6-digit Code
 */
export function validateOtp(code: string): ValidationResult {
  const errors: Record<string, string> = {}
  const cleaned = normalizeDigits(code || '').trim().replace(/\D/g, '')

  if (!cleaned) {
    errors.code = AUTH_VALIDATION_MESSAGES.codeEmpty
    errors.otp = AUTH_VALIDATION_MESSAGES.codeEmpty
  } else if (cleaned.length !== AUTH_FIELD_LIMITS.otpLength) {
    errors.code = AUTH_VALIDATION_MESSAGES.codeInvalid
    errors.otp = AUTH_VALIDATION_MESSAGES.codeInvalid
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}
