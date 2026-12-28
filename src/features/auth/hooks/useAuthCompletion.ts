import { useCallback } from 'react'
import { router } from 'expo-router'
import { buildVerifyEmailRoute, toExpoHref } from '../../../navigation/authRedirect'
import { useAuthStore } from '../../../store/authStore'
import { usePendingVerificationStore } from '../../../store/pendingVerificationStore'
import type { AuthResponse } from '../../../types/auth.types'
import { needsVerification, pickVerificationToken } from '../../../utils/verificationFlow'
import { useDeferredPostAuthRedirect } from './useDeferredPostAuthRedirect'

export type CompleteAuth = (data: AuthResponse, fallbackEmail: string) => Promise<void>

/** What follows an accepted sign-in or sign-up: the email check when it is still owed, or the session. */
export function useAuthCompletion(redirect?: string): CompleteAuth {
  const setAuth = useAuthStore((state) => state.setAuth)
  const goOn = useDeferredPostAuthRedirect(redirect)

  return useCallback(
    async (data, fallbackEmail) => {
      if (needsVerification(data)) {
        const email = data.user?.email || fallbackEmail
        usePendingVerificationStore.getState().setPending({
          email,
          token: pickVerificationToken(data),
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
        })
        router.replace(toExpoHref(buildVerifyEmailRoute(email, redirect)))
        return
      }
      if (data.user && data.accessToken && data.refreshToken) {
        await setAuth(data.user, data.accessToken, data.refreshToken)
        goOn()
      }
    },
    [redirect, setAuth, goOn],
  )
}
