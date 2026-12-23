import { useInfiniteQuery } from '@tanstack/react-query'
import { listingsApi } from '../api/listings'
import type { CarsQuery } from '../types/contracts/carsQuery'
import { Listing } from '../types/listing.types'
import { mapListingToCard } from '../utils/mappers'
import { parseListEnvelope } from '../utils/parseListEnvelope'

export function useInfiniteCarListings(params?: CarsQuery) {
  const limit = params?.limit || 30

  return useInfiniteQuery({
    queryKey: ['car-listings-infinite', params],
    queryFn: async ({ pageParam }) => {
      const res = await listingsApi.getAll({ ...params, page: pageParam, limit })
      const { items, meta, hasNextPage } = parseListEnvelope<Listing>(res.data)
      const resolvedHasNextPage = meta !== undefined ? hasNextPage : items.length === limit

      return {
        items: items.map(mapListingToCard),
        nextPage: resolvedHasNextPage ? pageParam + 1 : undefined,
      }
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
  })
}
