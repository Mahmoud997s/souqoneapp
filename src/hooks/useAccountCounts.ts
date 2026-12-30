import { queryOptions, useQuery } from '@tanstack/react-query'
import { usersApi } from '../api/users'
import { favoriteCountQuery } from '../features/favorites/favoriteCountQuery'

/** Under "my-listings", so that whatever changes the lists also reads the number again. */
export const myListingCountQuery = queryOptions({
  queryKey: ['my-listings', 'count'] as const,
  queryFn: async () => (await usersApi.getListingCounts()).data.total,
  staleTime: 60_000,
})

/** The two totals of the account page. Undefined until the server has answered. */
export function useAccountCounts(isSignedIn: boolean) {
  const listings = useQuery({ ...myListingCountQuery, enabled: isSignedIn })
  const favorites = useQuery({ ...favoriteCountQuery, enabled: isSignedIn })
  const { refetch: refetchListings } = listings
  const { refetch: refetchFavorites } = favorites

  return {
    listingsCount: listings.data,
    favoritesCount: favorites.data,
    isError: listings.isError || favorites.isError,
    isRefetching: listings.isRefetching || favorites.isRefetching,
    refetch: async () => {
      await Promise.all([refetchListings(), refetchFavorites()])
    },
  }
}
