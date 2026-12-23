import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { favoritesApi } from '../../api/favorites'
import { useAuthStore } from '../../store/authStore'

export const FAVORITE_IDS_QUERY_KEY = ['favorite-ids'] as const

const EMPTY_SET = new Set<string>()

function useFavoriteIdsQuery<T = Set<string>>(select?: (ids: Set<string>) => T) {
  const isLoggedIn = Boolean(useAuthStore((s) => s.isLoggedIn))
  const query = useQuery({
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
    select,
  })
  return { isLoggedIn, query }
}

/** Whether one listing is a favourite, or undefined before the list is read. Its card draws again only when this answer changes. */
export function useIsFavoriteId(key: string): boolean | undefined {
  const { isLoggedIn, query } = useFavoriteIdsQuery(useCallback((ids: Set<string>) => ids.has(key), [key]))
  return isLoggedIn ? query.data : undefined
}

export function useFavoriteIds() {
  const { isLoggedIn, query } = useFavoriteIdsQuery()

  const ids = useMemo(() => {
    if (!isLoggedIn || !query.data) {
      return EMPTY_SET
    }
    return query.data
  }, [isLoggedIn, query.data])

  return {
    ids,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    data: query.data,
  }
}
