import { queryOptions } from '@tanstack/react-query'
import { usersApi } from '../../api/users'

/** Under "my-listings", so that whatever changes the lists also reads the numbers again. */
export const listingCountsQuery = queryOptions({
  queryKey: ['my-listings', 'counts'] as const,
  queryFn: async () => (await usersApi.getListingCounts()).data,
  staleTime: 60_000,
})
