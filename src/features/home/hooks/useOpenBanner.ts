import { useCallback } from 'react'
import { router } from 'expo-router'
import type { HomeBanner } from '../../../constants/homeBanners'
import { useRequireAuth } from '../../../hooks/useRequireAuth'
import type { HomeArea } from '../location/homeLocationLabel'

/** What the services page filters by, when the home's place is known. */
function areaParams({ governorateId, governorateName, wilayaId, wilayaName }: HomeArea) {
  return {
    governorateId: String(governorateId),
    ...(governorateName ? { governorate: governorateName } : null),
    ...(wilayaId ? { wilayaId: String(wilayaId) } : null),
    ...(wilayaName ? { wilaya: wilayaName } : null),
  }
}

/** Opens a banner's page: filtered as the banner says, near the home's place, or after a guest has signed in, as the banner says. */
export function useOpenBanner(area: HomeArea | null) {
  const { requireAuth } = useRequireAuth()
  return useCallback(
    ({ route, filters, needsAccount, nearby }: HomeBanner) => {
      if (needsAccount) requireAuth(route, () => router.push(route))
      else router.push({ pathname: route, params: { ...filters, ...(nearby && area ? areaParams(area) : null) } })
    },
    [area, requireAuth],
  )
}
