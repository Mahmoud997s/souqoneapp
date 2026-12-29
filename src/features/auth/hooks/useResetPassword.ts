import { useCallback, useState } from 'react'
import { authApi } from '../../../api/auth'
import { AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { buildResetPasswordPayload, buildVerifyEmailCode, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { AUTH_FIELD_LIMITS, normalizeEmail, validateResetPassword } from '../../../utils/authValidation'
import { refusedFields } from '../model/authErrors'
import { useAuthFieldErrors } from './useAuthFieldErrors'

/** The server calls the new password `newPassword`. */
const OWN_TEXT = { email: MESSAGES.emailInvalid, code: MESSAGES.codeInvalid, newPassword: MESSAGES.passwordPolicy }

/** Setting a new password with the code that went to the address. */
export function useResetPassword(givenEmail: string) {
  const [email, setEmail] = useState(givenEmail)
  const [otp, setOtp] = useState<string[]>(Array(AUTH_FIELD_LIMITS.otpLength).fill(''))
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const { errors, setErrors, generalError, setGeneralError, clearFieldError } = useAuthFieldErrors()

  const changeEmail = useCallback(
    (value: string) => {
      setEmail(value)
      clearFieldError('email')
    },
    [clearFieldError],
  )
  const changeOtp = useCallback(
    (next: string[]) => {
      setOtp(next)
      clearFieldError('code')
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
  const changeConfirm = useCallback(
    (value: string) => {
      setConfirm(value)
      clearFieldError('confirm')
    },
    [clearFieldError],
  )

  const showRefusal = (err: unknown) => {
    const { newPassword, ...fields } = refusedFields(err, OWN_TEXT)
    if (newPassword) setErrors({ ...fields, password: newPassword })
    else if (Object.keys(fields).length > 0) setErrors(fields)
    else setGeneralError(resolveSafeAuthErrorMessage(err, MESSAGES.genericError))
  }

  const submit = async () => {
    if (loading) return
    setGeneralError('')
    const code = buildVerifyEmailCode(otp)
    const check = validateResetPassword({ email: normalizeEmail(email), code, password, confirmPassword: confirm })
    if (!check.isValid) {
      setErrors(check.errors)
      return
    }

    setLoading(true)
    try {
      await authApi.resetPassword(buildResetPasswordPayload({ email, code, password }))
      setDone(true)
    } catch (err: unknown) {
      showRefusal(err)
    } finally {
      setLoading(false)
    }
  }

  return {
    email,
    otp,
    password,
    confirm,
    loading,
    done,
    errors,
    generalError,
    changeEmail,
    changeOtp,
    changePassword,
    changeConfirm,
    submit,
  }
}
