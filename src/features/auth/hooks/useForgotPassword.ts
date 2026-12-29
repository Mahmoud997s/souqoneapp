import { useCallback, useState } from 'react'
import { authApi } from '../../../api/auth'
import { AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { buildForgotPasswordEmail, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { validateForgotPassword } from '../../../utils/authValidation'

/** Asking for a code that sets a new password. */
export function useForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const changeEmail = useCallback((value: string) => {
    setEmail(value)
    setError('')
  }, [])

  const submit = async () => {
    if (loading) return
    const clean = buildForgotPasswordEmail(email)
    const check = validateForgotPassword(clean)
    if (!check.isValid) {
      setError(check.errors.email || MESSAGES.forgotEmailEmpty)
      return
    }

    setError('')
    setLoading(true)
    try {
      await authApi.forgotPassword(clean)
      setSent(true)
    } catch (err: unknown) {
      setError(resolveSafeAuthErrorMessage(err, MESSAGES.genericError))
    } finally {
      setLoading(false)
    }
  }

  return { email, sentTo: buildForgotPasswordEmail(email), error, loading, sent, changeEmail, submit }
}
