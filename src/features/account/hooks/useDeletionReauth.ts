import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  AppleAuthError,
  isAppleAuthAvailable,
  performAppleReauth,
  type AppleReauthResult,
} from '../../../services/appleAuth'
import {
  GoogleSignin,
  isErrorWithCode,
  isGoogleSignInAvailable,
  isSuccessResponse,
  statusCodes,
} from '../../../services/googleAuth'
import { dialogService } from '../../../store/dialogStore'
import type { DeleteAccountPayload } from '../../../api/users'
import type { User } from '../../../types/auth.types'
import { logError } from '../../../utils/safeLog'

export type ReauthMethod = NonNullable<User['deletionReauthMethod']>

const ALERT_TITLE = 'خطأ'

function isAbandoned(err: unknown): boolean {
  if (!isErrorWithCode(err) || typeof err !== 'object' || !err || !('code' in err)) return false
  return err.code === statusCodes.SIGN_IN_CANCELLED || err.code === statusCodes.IN_PROGRESS
}

/** The proof of who is asking, in the way the server says this account gives it. */
export function useDeletionReauth(method: ReauthMethod) {
  const [password, setPassword] = useState('')
  const [googleIdToken, setGoogleIdToken] = useState<string | null>(null)
  const [apple, setApple] = useState<AppleReauthResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [appleAvailable, setAppleAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    void isAppleAuthAvailable().then(setAppleAvailable)
  }, [])

  const confirmWithGoogle = async () => {
    if (!isGoogleSignInAvailable() || !GoogleSignin) return
    setBusy(true)
    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
      }
      const response = await GoogleSignin.signIn()
      if (!isSuccessResponse(response)) return
      const idToken = response.data?.idToken
      if (idToken) setGoogleIdToken(idToken)
      else dialogService.alert(ALERT_TITLE, 'تعذر الحصول على رمز التحقق من Google. يرجى إعادة المحاولة.')
    } catch (err: unknown) {
      if (!isAbandoned(err)) dialogService.alert(ALERT_TITLE, 'فشل التحقق عبر حساب Google. يرجى إعادة المحاولة.')
    } finally {
      setBusy(false)
    }
  }

  const confirmWithApple = async () => {
    setBusy(true)
    try {
      const credentials = await performAppleReauth()
      if (!credentials) return
      if (credentials.appleAuthorizationCode) setApple(credentials)
      else dialogService.alert(ALERT_TITLE, 'لم يتم استلام رمز التفويض من Apple. يرجى المحاولة مرة أخرى.')
    } catch (err: unknown) {
      logError('Apple Reauth Error', err)
      dialogService.alert(
        ALERT_TITLE,
        err instanceof AppleAuthError ? err.message : 'فشل التحقق عبر حساب Apple. يرجى إعادة المحاولة.',
      )
    } finally {
      setBusy(false)
    }
  }

  const appleComplete = Boolean(apple?.appleIdentityToken && apple.appleNonce && apple.appleAuthorizationCode)
  const isReady = {
    password: password.length > 0,
    google: Boolean(googleIdToken),
    apple: appleComplete,
    confirmation: true,
  }[method]

  /** The part of the request that carries the proof. */
  const proof = (): Omit<DeleteAccountPayload, 'confirmation'> => {
    if (method === 'password') return { password }
    if (method === 'google' && googleIdToken) return { googleIdToken }
    if (method === 'apple' && apple) return { ...apple }
    return {}
  }

  return {
    password,
    setPassword,
    hasGoogle: Boolean(googleIdToken),
    hasApple: Boolean(apple),
    appleUnsupported: Platform.OS !== 'ios' || appleAvailable === false,
    busy,
    confirmWithGoogle,
    confirmWithApple,
    /** Apple's proof works once. */
    forgetApple: () => setApple(null),
    isReady,
    proof,
  }
}

export type DeletionReauthState = ReturnType<typeof useDeletionReauth>
