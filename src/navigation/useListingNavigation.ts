import { useCallback } from 'react'
import { useRouter } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import {
  detailRoute,
  editRoute,
  loginRoute,
  type EditStartStep,
  postEntryRoute,
} from './listingRoutes'

export function useListingNavigation() {
  const router = useRouter()
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)

  const goToLogin = useCallback(
    (redirect?: string, method: 'push' | 'replace' = 'push') => {
      const target = loginRoute(redirect)
      if (method === 'replace') {
        router.replace(target)
      } else {
        router.push(target)
      }
    },
    [router]
  )

  const openListing = useCallback(
    (entityType: string | null | undefined, id: string) => {
      router.push(detailRoute(entityType, id))
    },
    [router]
  )

  const openPostListing = useCallback(
    (options?: { requireAuth?: boolean }) => {
      if (options?.requireAuth && !isLoggedIn) {
        goToLogin('/(modals)/post-category')
        return
      }
      router.push(postEntryRoute())
    },
    [goToLogin, isLoggedIn, router]
  )

  const editListing = useCallback(
    (entityType: string | null | undefined, id: string, startAt?: EditStartStep) => {
      router.push(editRoute(entityType, id, startAt))
    },
    [router]
  )

  return {
    openListing,
    editListing,
    openPostListing,
    goToLogin,
  }
}
