import { useQuery } from '@tanstack/react-query'
import { listingsApi } from '../api/listings'
import { favoritesApi } from '../api/favorites'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { favoriteCard } from '../utils/favoriteCard'
import { mapListingToCard } from '../utils/mappers'

export const MY_LISTINGS_QUERY_KEY = ['my-listings'] as const

export async function fetchMyListings() {
  const res = await listingsApi.getMy()
  const { items } = parseListEnvelope<object>(res.data)
  return items.map(mapListingToCard)
}

export function useMyListings() {
  return useQuery({
    queryKey: MY_LISTINGS_QUERY_KEY,
    queryFn: fetchMyListings,
    staleTime: 60_000,
  })
}

export function useFavorites() {
  return useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const { data } = await favoritesApi.getAll()
      return parseListEnvelope<object>(data).items.flatMap((favorite) => favoriteCard(favorite) ?? [])
    },
  })
}
