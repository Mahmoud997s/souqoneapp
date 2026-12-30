import { queryOptions } from '@tanstack/react-query'
import { favoritesApi } from '../../api/favorites'

/** Under "favorites", so that a heart pressed anywhere reads the number again. */
export const favoriteCountQuery = queryOptions({
  queryKey: ['favorites', 'count'] as const,
  queryFn: async () => (await favoritesApi.count()).data.meta.total,
  staleTime: 60_000,
})
