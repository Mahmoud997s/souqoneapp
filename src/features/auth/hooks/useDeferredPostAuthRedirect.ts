import { useCallback, useEffect, useRef } from 'react'
import { router } from 'expo-router'
import { resolvePostAuthTarget, toExpoHref } from '../../../navigation/authRedirect'

const POST_AUTH_REDIRECT_DELAY_MS = 100

/**
 * Schedules post-auth navigation after `setAuth` settles (100ms delay) and cancels
 * any pending redirect if the auth screen unmounts before the timer fires.
 */
export function useDeferredPostAuthRedirect(redirect?: string): () => void {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  return useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      router.replace(toExpoHref(resolvePostAuthTarget(redirect)))
    }, POST_AUTH_REDIRECT_DELAY_MS)
  }, [redirect])
}
