import { useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'
import { favoritesApi } from '../../api/favorites'
import { useAuthStore } from '../../store/authStore'

export const FAVORITE_IDS_QUERY_KEY = ['favorite-ids'] as const

/** Whether one listing is a favourite, or undefined before the list is read. Its card draws again only when this answer changes. */
export function useIsFavoriteId(key: string): boolean | undefined {
  const isLoggedIn = Boolean(useAuthStore((s) => s.isLoggedIn))
  const { data } = useQuery({
    queryKey: FAVORITE_IDS_QUERY_KEY,
    queryFn: async () => {
      if (typeof favoritesApi?.ids !== 'function') {
        return new Set<string>()
      }
      const res = await favoritesApi.ids()
      const raw = Array.isArray(res?.data) ? res.data : []
      return new Set<string>(raw)
    },
    enabled: isLoggedIn,
    staleTime: 1000 * 60 * 5,
    select: useCallback((ids: Set<string>) => ids.has(key), [key]),
  })
  return isLoggedIn ? data : undefined
}
