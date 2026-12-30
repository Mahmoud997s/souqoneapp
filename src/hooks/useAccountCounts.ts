import { useQuery } from '@tanstack/react-query'
import { favoriteCountQuery } from '../features/favorites/favoriteCountQuery'
import { listingCountsQuery } from '../features/my-listings/listingCountsQuery'
import type { ListingCounts } from '../types/my-listings.types'

const totalOf = (counts: ListingCounts) => counts.total

/** The two totals of the account page. Undefined until the server has answered. */
export function useAccountCounts(isSignedIn: boolean) {
  const listings = useQuery({ ...listingCountsQuery, select: totalOf, enabled: isSignedIn })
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
