import { useCallback, useState } from 'react'
import {
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  isAgeConfirmationRequiredError,
  isTermsRequiredError,
} from '../../../utils/termsAndContentErrors'
import { notifyAgeConfirmationRequired, notifyTermsConsentRequired } from '../../../utils/termsConsentFeedback'

interface ConsentErrors {
  terms?: string
  age?: string
}

/** The two boxes a new account ticks: the terms, and being 18 or older. */
export function useConsent() {
  const [terms, setTerms] = useState(false)
  const [age, setAge] = useState(false)
  const [errors, setErrors] = useState<ConsentErrors>({})

  const toggleTerms = useCallback(() => {
    setTerms((value) => !value)
    setErrors((prev) => ({ ...prev, terms: undefined }))
  }, [])

  const toggleAge = useCallback(() => {
    setAge((value) => !value)
    setErrors((prev) => ({ ...prev, age: undefined }))
  }, [])

  const reset = useCallback(() => {
    setTerms(false)
    setAge(false)
    setErrors({})
  }, [])

  /** False when a box is empty, after saying so under it and in a toast. */
  const requireBoth = useCallback(() => {
    setErrors({
      terms: terms ? undefined : TERMS_REQUIRED_MESSAGE_AR,
      age: age ? undefined : AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
    })
    if (!terms) notifyTermsConsentRequired()
    else if (!age) notifyAgeConfirmationRequired()
    return terms && age
  }, [terms, age])

  /** Puts the server's refusal under its box. False when the refusal is about something else. */
  const showRefusal = useCallback((err: unknown) => {
    if (isTermsRequiredError(err)) setErrors({ terms: TERMS_REQUIRED_MESSAGE_AR })
    else if (isAgeConfirmationRequiredError(err)) setErrors({ age: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR })
    else return false
    return true
  }, [])

  const showError = useCallback((message: string) => setErrors({ terms: message }), [])

  return { terms, age, errors, complete: terms && age, toggleTerms, toggleAge, reset, requireBoth, showRefusal, showError }
}

export type Consent = ReturnType<typeof useConsent>
