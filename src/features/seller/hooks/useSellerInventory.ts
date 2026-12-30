import { useMemo } from 'react'
import { usePublicProfileBuses } from '../../../hooks/public-profile/usePublicProfileBuses'
import { usePublicProfileCars } from '../../../hooks/public-profile/usePublicProfileCars'
import { usePublicProfileEquipment } from '../../../hooks/public-profile/usePublicProfileEquipment'
import { usePublicProfileParts } from '../../../hooks/public-profile/usePublicProfileParts'
import { usePublicProfileServices } from '../../../hooks/public-profile/usePublicProfileServices'
import type { PublicProfileListingVertical } from '../../../hooks/public-profile/publicProfileKeys'
import { itemsOfPages } from '../../../utils/pagedItems'

/** The seller's ads of the open section. Only that section is read. */
export function useSellerInventory(userId: string, section: PublicProfileListingVertical) {
  const cars = usePublicProfileCars(userId, section === 'car')
  const buses = usePublicProfileBuses(userId, section === 'bus')
  const equipment = usePublicProfileEquipment(userId, section === 'equipment')
  const parts = usePublicProfileParts(userId, section === 'part')
  const services = usePublicProfileServices(userId, section === 'service')
  const query = { car: cars, bus: buses, equipment, part: parts, service: services }[section]
  const pages = query.data?.pages
  const items = useMemo(() => itemsOfPages(pages, (page) => page.data), [pages])

  return {
    items,
    error: query.error,
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching && !query.isFetchingNextPage,
    isLoadingMore: query.isFetchingNextPage,
    refetch: () => query.refetch(),
    /** Reads again what failed: the next page, or the section. */
    retry: () => {
      if (query.isFetchNextPageError) void query.fetchNextPage()
      else void query.refetch()
    },
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage && !query.isError) void query.fetchNextPage()
    },
  }
}
