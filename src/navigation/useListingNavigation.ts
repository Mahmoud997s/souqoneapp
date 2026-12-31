import { useCallback, useState } from 'react'
import { useRouter } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import {
  detailRoute,
  editRoute,
  loginRoute,
  type EditStartStep,
  normalizeListingEntityType,
  postEntryRoute,
  startEdit,
  type EditableListingPayload,
} from './listingRoutes'
import { unwrapApiData } from '../utils/unwrapApiData'
import type { CarDetailApi } from '../types/carDetailApi.types'

export function useListingNavigation() {
  const router = useRouter()
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const [isEditingLoading, setIsEditingLoading] = useState(false)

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
    async (
      entityType: string | null | undefined,
      id: string,
      item?: EditableListingPayload | CarDetailApi,
      startAt?: EditStartStep
    ): Promise<boolean> => {
      const normalized = normalizeListingEntityType(entityType)

      if (item) {
        const route = startEdit(normalized, item, startAt)
        router.push(route)
        return true
      }

      // These edits read their ad themselves.
      if (normalized !== 'SPARE_PART' && normalized !== 'CAR_SERVICE') {
        router.push(editRoute(normalized, id, startAt))
        return true
      }

      setIsEditingLoading(true)
      try {
        const api = normalized === 'SPARE_PART' ? partsApi : servicesApi
        const fetched = unwrapApiData<unknown>(await api.getById(id)) as EditableListingPayload
        const route = startEdit(normalized, fetched, startAt)
        router.push(route)
        return true
      } catch {
        toastService.show({
          kind: 'error',
          title: 'تعذر تحميل بيانات الإعلان، يرجى المحاولة مرة أخرى',
        })
        return false
      } finally {
        setIsEditingLoading(false)
      }
    },
    [router]
  )

  return {
    isEditingLoading,
    openListing,
    editListing,
    openPostListing,
    goToLogin,
  }
}
