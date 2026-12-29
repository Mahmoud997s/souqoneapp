import { useCallback, useEffect, useRef, useState } from 'react'
import { BackHandler } from 'react-native'
import { router } from 'expo-router'
import { authApi } from '../../../api/auth'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { resolvePostAuthTarget, toExpoHref } from '../../../navigation/authRedirect'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { dialogService } from '../../../store/dialogStore'
import { usePendingVerificationStore } from '../../../store/pendingVerificationStore'
import { buildVerifyEmailCode, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { AUTH_FIELD_LIMITS, validateOtp } from '../../../utils/authValidation'
import { resolveVerifiedSession } from '../../../utils/verificationFlow'
import { redirectIfAccountBlocked } from '../model/authErrors'

const NO_DIGITS: string[] = Array(AUTH_FIELD_LIMITS.otpLength).fill('')

/** The email check of a new account: the code, a new code, and a new address. */
export function useVerifyEmail(redirect?: string) {
  const setAuth = useAuthStore((state) => state.setAuth)
  const { pending, setPending, clear } = usePendingVerificationStore()
  const [otp, setOtp] = useState(NO_DIGITS)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  // True once the page is on its way out, so the empty store does not send it to sign in as well.
  const leaving = useRef(false)

  useEffect(() => {
    if (!pending && !leaving.current) router.replace(loginRoute(redirect))
  }, [pending, redirect])

  // Android's back button stays off: the header's way back is the one that says where it goes.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])

  const changeOtp = useCallback((next: string[]) => {
    setOtp(next)
    setError('')
  }, [])

  const finish = () => {
    leaving.current = true
    clear()
  }

  const showFailure = (err: unknown, fallback: string) => {
    if (redirectIfAccountBlocked(err)) finish()
    else setError(resolveSafeAuthErrorMessage(err, fallback))
  }

  const submit = async () => {
    if (loading) return
    const code = buildVerifyEmailCode(otp)
    const check = validateOtp(code)
    if (!check.isValid) {
      setError(check.errors.code || MESSAGES.codeInvalid)
      return
    }
    if (!pending) return

    setError('')
    setLoading(true)
    try {
      const res = await authApi.verifyEmail(code, pending.token)
      const session = resolveVerifiedSession(res.data, pending)
      if (session) await setAuth(session.user, session.accessToken, session.refreshToken)
      finish()
      if (session) {
        router.replace(toExpoHref(resolvePostAuthTarget(redirect)))
      } else {
        dialogService.alert(AUTH_COPY.verify.verifiedAlertTitle, AUTH_COPY.verify.verifiedAlertBody)
        router.replace(loginRoute(redirect))
      }
    } catch (err: unknown) {
      showFailure(err, MESSAGES.verifyFallbackError)
    } finally {
      setLoading(false)
    }
  }

  /** True when a new code was asked for, so the wait starts again. */
  const resend = async () => {
    if (!pending) return false
    try {
      await authApi.resendVerification(pending.token)
      setError('')
      return true
    } catch (err: unknown) {
      showFailure(err, MESSAGES.resendFallbackError)
      return false
    }
  }

  /** Moves the account to another address. Gives what to say under the field, or null once it moved. */
  const changeEmail = async (email: string) => {
    if (!pending) return null
    try {
      const { data } = await authApi.changeEmail(email, pending.token)
      setPending({ ...pending, email: data.user.email, token: data.verificationToken })
      setOtp(NO_DIGITS)
      setError(data.emailSent ? '' : MESSAGES.resendFallbackError)
      return null
    } catch (err: unknown) {
      if (!redirectIfAccountBlocked(err)) return resolveSafeAuthErrorMessage(err, MESSAGES.genericError)
      finish()
      return null
    }
  }

  /** Leaves the check for later: signing in again brings it back. */
  const leave = () => {
    finish()
    router.replace(loginRoute(redirect))
  }

  return { pending, otp, error, loading, changeOtp, submit, resend, changeEmail, leave }
}
