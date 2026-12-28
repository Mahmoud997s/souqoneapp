import { useCallback, useState } from 'react'
import { authApi } from '../../../api/auth'
import { AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { buildLoginPayload, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { normalizeEmail, validateLogin } from '../../../utils/authValidation'
import { logError } from '../../../utils/safeLog'
import { redirectIfAccountBlocked, refusedFields } from '../model/authErrors'
import type { AuthBusy } from '../model/authBusy'
import type { CompleteAuth } from './useAuthCompletion'
import { useAuthFieldErrors } from './useAuthFieldErrors'

const OWN_TEXT = { email: MESSAGES.emailInvalid, password: MESSAGES.loginFallbackError }

/** The email and password form of the sign-in page. */
export function useLoginForm({ complete, busy, setBusy }: AuthBusy & { complete: CompleteAuth }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { errors, setErrors, generalError, setGeneralError, clearFieldError } = useAuthFieldErrors()

  const changeEmail = useCallback(
    (value: string) => {
      setEmail(value)
      clearFieldError('email')
    },
    [clearFieldError],
  )
  const changePassword = useCallback(
    (value: string) => {
      setPassword(value)
      clearFieldError('password')
    },
    [clearFieldError],
  )
  const clearGeneralError = useCallback(() => setGeneralError(''), [setGeneralError])

  const submit = async () => {
    if (busy) return
    setGeneralError('')
    const cleanEmail = normalizeEmail(email)
    const check = validateLogin({ email: cleanEmail, password })
    if (!check.isValid) {
      setErrors(check.errors)
      return
    }

    setBusy('password')
    try {
      const res = await authApi.login(buildLoginPayload({ email, password }))
      await complete(res.data, cleanEmail)
    } catch (err: unknown) {
      if (redirectIfAccountBlocked(err)) return
      logError('Login Error', err)
      const fields = refusedFields(err, OWN_TEXT)
      if (Object.keys(fields).length > 0) setErrors(fields)
      else setGeneralError(resolveSafeAuthErrorMessage(err, MESSAGES.loginFallbackError))
    } finally {
      setBusy(null)
    }
  }

  return { email, password, errors, generalError, changeEmail, changePassword, clearGeneralError, submit }
}
