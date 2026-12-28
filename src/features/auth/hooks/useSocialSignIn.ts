import { useCallback, useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { authApi } from '../../../api/auth'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { isAppleAuthAvailable, signInWithApple } from '../../../services/appleAuth'
import {
  GoogleSignin,
  configureGoogleSignIn,
  isErrorWithCode,
  isGoogleSignInAvailable,
  isSuccessResponse,
  statusCodes,
} from '../../../services/googleAuth'
import { dialogService } from '../../../store/dialogStore'
import type { AppleLoginPayload } from '../../../types/auth.types'
import { buildAppleConsentRetryPayload, extractAuthHttpError, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { logError } from '../../../utils/safeLog'
import { isOAuthConsentRequiredError } from '../../../utils/termsAndContentErrors'
import type { AuthBusy } from '../model/authBusy'
import { redirectIfAccountBlocked } from '../model/authErrors'
import type { CompleteAuth } from './useAuthCompletion'
import { useConsent } from './useConsent'

/** A sign-in the server holds until a new account accepts the terms. */
type Held = { provider: 'google'; idToken: string } | { provider: 'apple'; payload: AppleLoginPayload }

const LOGIN = AUTH_COPY.login

/** Apple's refusals that have something to tell the person, by status and code. */
function appleRefusal(err: unknown): [title: string, body: string] {
  const { status, code } = extractAuthHttpError(err)
  if (status === 400 && code === 'APPLE_EMAIL_REQUIRED') return [LOGIN.appleEmailRequiredTitle, LOGIN.appleEmailRequiredBody]
  if (status === 409 && code === 'ACCOUNT_LINK_REQUIRED') return [LOGIN.appleLinkRequiredTitle, LOGIN.appleLinkRequiredBody]
  if (status === 503) return [LOGIN.appleUnavailableTitle, LOGIN.appleUnavailableBody]
  if (status !== 401) logError('Apple Login Error', err)
  return [LOGIN.loginErrorTitle, LOGIN.appleFallbackError]
}

/** True when Google's sheet was closed or is still open: there is nothing to say. */
function isGoogleDismissal(err: unknown): boolean {
  if (!isErrorWithCode(err)) return false
  const { code } = err as { code?: unknown }
  return code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS
}

function showGoogleRefusal(err: unknown): void {
  if (isErrorWithCode(err) && (err as { code?: unknown }).code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    dialogService.alert(LOGIN.alertTitle, LOGIN.googlePlayUnavailable)
    return
  }
  logError('Google Login Error', err)
  dialogService.alert(LOGIN.loginErrorTitle, resolveSafeAuthErrorMessage(err, LOGIN.googleFallbackError))
}

/** The id token of the Google account the person picked, or null when they picked none. */
async function pickGoogleAccount(): Promise<string | null> {
  if (!GoogleSignin) return null
  if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
  const response = await GoogleSignin.signIn()
  if (!isSuccessResponse(response)) return null
  const idToken = response.data?.idToken
  if (!idToken) throw new Error(LOGIN.googleTokenMissing)
  return idToken
}

/** Signing in with Google or Apple, and the consent a new account gives on the way. */
export function useSocialSignIn({ complete, busy, setBusy, onStart }: AuthBusy & { complete: CompleteAuth; onStart: () => void }) {
  const [appleAvailable, setAppleAvailable] = useState(false)
  const [held, setHeld] = useState<Held | null>(null)
  const [confirming, setConfirming] = useState(false)
  const consent = useConsent()
  const { reset: resetConsent } = consent

  useEffect(() => {
    let active = true
    configureGoogleSignIn()
    isAppleAuthAvailable().then((available) => {
      if (active) setAppleAvailable(available)
    })
    return () => {
      active = false
    }
  }, [])

  const hold = useCallback(
    (next: Held) => {
      resetConsent()
      setHeld(next)
    },
    [resetConsent],
  )

  const google = useCallback(async () => {
    if (busy) return
    onStart()
    if (!isGoogleSignInAvailable() || !GoogleSignin) {
      dialogService.alert(LOGIN.alertTitle, LOGIN.googleDevBuildRequired)
      return
    }
    setBusy('google')
    let idToken: string | null = null
    try {
      idToken = await pickGoogleAccount()
      if (!idToken) return
      const res = await authApi.loginGoogle(idToken)
      await complete(res.data, '')
    } catch (err: unknown) {
      if (isOAuthConsentRequiredError(err) && idToken) hold({ provider: 'google', idToken })
      else if (!redirectIfAccountBlocked(err) && !isGoogleDismissal(err)) showGoogleRefusal(err)
    } finally {
      setBusy(null)
    }
  }, [busy, setBusy, onStart, complete, hold])

  const apple = useCallback(async () => {
    if (busy) return
    onStart()
    setBusy('apple')
    let payload: AppleLoginPayload | null = null
    try {
      payload = await signInWithApple()
      if (!payload) return
      const res = await authApi.loginApple(payload)
      await complete(res.data, '')
    } catch (err: unknown) {
      if (isOAuthConsentRequiredError(err) && payload) hold({ provider: 'apple', payload })
      else if (!redirectIfAccountBlocked(err)) dialogService.alert(...appleRefusal(err))
    } finally {
      setBusy(null)
    }
  }, [busy, setBusy, onStart, complete, hold])

  const cancelConsent = () => {
    if (confirming) return
    setHeld(null)
    resetConsent()
  }

  const confirmConsent = async () => {
    if (!held || confirming || !consent.requireBoth()) return
    setConfirming(true)
    try {
      const res =
        held.provider === 'google'
          ? await authApi.loginGoogle(held.idToken, true, true)
          : await authApi.loginApple(buildAppleConsentRetryPayload(held.payload))
      setHeld(null)
      resetConsent()
      await complete(res.data, '')
    } catch (err: unknown) {
      if (!consent.showRefusal(err)) {
        logError('OAuth Terms Confirm Error', err)
        consent.showError(MESSAGES.oauthConfirmFallbackError)
      }
    } finally {
      setConfirming(false)
    }
  }

  return {
    showApple: Platform.OS === 'ios' && appleAvailable,
    google,
    apple,
    consent,
    consentNeeded: held !== null,
    confirming,
    confirmConsent,
    cancelConsent,
  }
}
