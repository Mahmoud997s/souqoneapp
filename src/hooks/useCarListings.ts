import { useQuery, useInfiniteQuery } from '@tanstack/react-query'
import { listingsApi } from '../api/listings'
import type { CarsQuery } from '../types/contracts/carsQuery'
import { Listing } from '../types/listing.types'
import { UnifiedCardItem } from '../types/unified-card.types'
import { mapListingToCard } from '../utils/mappers'
import { parseListEnvelope } from '../utils/parseListEnvelope'

export function useCarListings(params?: CarsQuery, options?: any) {
  return useQuery<UnifiedCardItem[], Error>({
    queryKey: ['car-listings', params],
    queryFn: async () => {
      const res = await listingsApi.getAll(params)
      const { items } = parseListEnvelope<Listing>(res.data)
      return items.map(mapListingToCard)
    },
    ...options,
  })
}

export function useInfiniteCarListings(params?: CarsQuery, options?: any) {
  const limit = params?.limit || 30

  return useInfiniteQuery({
    queryKey: ['car-listings-infinite', params],
    queryFn: async ({ pageParam = 1 }) => {
      const pageNum = pageParam as number
      const res = await listingsApi.getAll({ ...params, page: pageNum, limit })
      const { items, meta, hasNextPage } = parseListEnvelope<Listing>(res.data)
      const resolvedHasNextPage = meta !== undefined ? hasNextPage : items.length === limit

      return {
        items: items.map(mapListingToCard),
        nextPage: resolvedHasNextPage ? pageNum + 1 : undefined,
      }
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 1,
    ...options,
  })
}
