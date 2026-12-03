import { useCallback, useState } from 'react'

/**
 * Shared field-errors + banner-error state for auth form screens (`login`, `register`, `reset-password`).
 * Editing a field clears that field's error and any stale top-level banner error.
 */
export function useAuthFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')

  const clearFieldError = useCallback((field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setGeneralError((prev) => (prev ? '' : prev))
  }, [])

  return {
    errors,
    setErrors,
    generalError,
    setGeneralError,
    clearFieldError,
  }
}
