export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR'

export interface User {
  id: string
  email: string
  username: string
  displayName?: string
  bio?: string
  phone?: string
  country?: string
  governorate?: string
  city?: string
  governorateId?: number
  wilayaId?: number
  /** Whether visitors of the seller page may call this number, and write to it on WhatsApp. */
  showPhoneOnProfile?: boolean
  showWhatsappOnProfile?: boolean
  /** Whether the phone is pushed about messages, and about the account's listings. */
  pushMessagesEnabled?: boolean
  pushListingsEnabled?: boolean
  governorateRef?: { id: number; nameAr: string; nameEn?: string }
  wilayaRef?: { id: number; nameAr: string; nameEn?: string }
  /** Server returns `UserRole` (`USER | ADMIN | MODERATOR`). Lowercase members retained only for legacy test fixtures. */
  role: UserRole | 'user' | 'admin'
  accountType?: 'private' | 'company'
  isVerified: boolean
  avatar?: string
  avatarUrl?: string
  createdAt: string
  deletionScheduledAt?: string | null
  deletionReauthMethod?: 'password' | 'google' | 'apple' | 'confirmation'
  hasPassword?: boolean
  hasGoogle?: boolean
  hasApple?: boolean
  termsAcceptedAt?: string | null
  termsVersion?: string | null
  currentTermsVersion?: string | null
}

export interface AppleLoginPayload {
  identityToken: string
  nonce: string
  fullName?: {
    givenName?: string
    familyName?: string
  }
  authorizationCode?: string
  acceptTerms?: boolean
  ageConfirmed?: boolean
}

export interface AuthResponse {
  accessToken?: string
  refreshToken?: string
  user?: User
  requiresVerification?: boolean
  verificationToken?: string
  emailSent?: boolean
}

export interface LoginDto {
  email: string
  password: string
}

export interface RegisterDto {
  email: string
  username: string
  password: string
  displayName?: string
  phone?: string
  country?: string
  governorate?: string
  city?: string
  governorateId?: number
  wilayaId?: number
  accountType?: 'private' | 'company'
  acceptTerms?: boolean
  ageConfirmed?: boolean
}

export interface ResetPasswordDto {
  email: string
  code: string
  newPassword: string
}

/** An account that still has to prove its address: the token the check takes, and whether the code went out. */
export interface VerificationChallenge {
  requiresVerification: true
  verificationToken: string
  emailSent: boolean
  user: { email: string }
}

export interface VerifyEmailResponse {
  message?: string
  accessToken?: string
  refreshToken?: string
  user?: User
}

export interface UserSummary {
  id: string
  username: string
  displayName?: string
  avatar?: string
  avatarUrl?: string
  isVerified?: boolean
  accountType?: 'private' | 'company'
}
