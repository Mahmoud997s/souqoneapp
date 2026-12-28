import { useCallback, useState } from 'react'
import { authApi } from '../../../api/auth'
import { AUTH_VALIDATION_MESSAGES as MESSAGES } from '../../../constants/authMessages'
import { buildRegisterPayload, resolveSafeAuthErrorMessage } from '../../../utils/authPayloads'
import { normalizeEmail, validateRegister } from '../../../utils/authValidation'
import { logError } from '../../../utils/safeLog'
import { CONTENT_BLOCKED_FIELD_MESSAGE_AR, extractContentBlockedInfo } from '../../../utils/termsAndContentErrors'
import { refusedFields } from '../model/authErrors'
import { useAuthFieldErrors } from './useAuthFieldErrors'
import type { CompleteAuth } from './useAuthCompletion'
import { useConsent } from './useConsent'

const EMPTY = { displayName: '', username: '', email: '', phone: '', password: '', confirmPassword: '' }

export type RegisterTextField = keyof typeof EMPTY

export interface RegisterPlace {
  governorateId: number | null
  wilayaId: number | null
  govLabel: string
  wilayaLabel: string
}

const NO_PLACE: RegisterPlace = { governorateId: null, wilayaId: null, govLabel: '', wilayaLabel: '' }

const OWN_TEXT = {
  displayName: MESSAGES.fieldRejected,
  username: MESSAGES.usernameInvalid,
  email: MESSAGES.emailInvalid,
  phone: MESSAGES.phoneInvalid,
  password: MESSAGES.passwordPolicy,
}

/** The sign-up form: what was typed, what is wrong with it, and sending it. */
export function useRegisterForm(complete: CompleteAuth) {
  const [values, setValues] = useState(EMPTY)
  const [place, setPlace] = useState(NO_PLACE)
  const [loading, setLoading] = useState(false)
  const consent = useConsent()
  const { errors, setErrors, generalError, setGeneralError, clearFieldError } = useAuthFieldErrors()

  const change = useCallback(
    (field: RegisterTextField, value: string) => {
      setValues((prev) => ({ ...prev, [field]: value }))
      clearFieldError(field)
    },
    [clearFieldError],
  )

  const changePlace = useCallback((governorateId: number, wilayaId: number, govLabel: string, wilayaLabel: string) => {
    setPlace({ governorateId, wilayaId, govLabel, wilayaLabel })
  }, [])

  const showRefusal = (err: unknown) => {
    if (consent.showRefusal(err)) return

    const blocked = extractContentBlockedInfo(err)
    if (blocked.isContentBlocked) {
      const { displayName, username } = blocked.fieldErrors
      if (displayName || username) setErrors({ ...(displayName && { displayName }), ...(username && { username }) })
      else setGeneralError(blocked.topLevelMessage || CONTENT_BLOCKED_FIELD_MESSAGE_AR)
      return
    }

    logError('Register Error', err)
    const fields = refusedFields(err, OWN_TEXT)
    if (Object.keys(fields).length > 0) setErrors(fields)
    else setGeneralError(resolveSafeAuthErrorMessage(err, MESSAGES.genericError))
  }

  const submit = async () => {
    if (loading) return
    setGeneralError('')
    const email = normalizeEmail(values.email)
    const check = validateRegister({ ...values, email })
    setErrors(check.errors)
    const consented = consent.requireBoth()
    if (!check.isValid || !consented) return

    setLoading(true)
    try {
      const res = await authApi.register(buildRegisterPayload({ ...values, ...place }))
      await complete(res.data, email)
    } catch (err: unknown) {
      showRefusal(err)
    } finally {
      setLoading(false)
    }
  }

  return { values, change, changePlace, place, errors, generalError, loading, consent, submit }
}
