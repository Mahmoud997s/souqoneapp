import { useQuery } from '@tanstack/react-query'
import { favoritesApi } from '../api/favorites'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { favoriteCard } from '../utils/favoriteCard'

export function useFavorites() {
  return useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const { data } = await favoritesApi.getAll()
      return parseListEnvelope<object>(data).items.flatMap((favorite) => favoriteCard(favorite) ?? [])
    },
  })
}
