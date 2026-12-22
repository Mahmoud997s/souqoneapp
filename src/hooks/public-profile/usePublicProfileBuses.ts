import { busesApi } from '../../api/buses'
import type { BusesQueryContract } from '../../types/contracts/busesQuery'
import { BusListing } from '../../types/bus.types'
import { mapBusToCard } from '../../utils/mappers'
import { PublicProfileApiPage } from './usePublicProfilePagedVertical'
import { usePublicProfilePagedVertical } from './usePublicProfilePagedVertical'

function fetchBusPage(params: BusesQueryContract): Promise<PublicProfileApiPage<BusListing>> {
  return busesApi.getAll(params).then((response) => response.data)
}

export function usePublicProfileBuses(userId: string, enabled = true) {
  return usePublicProfilePagedVertical<BusListing, BusesQueryContract>({
    userId,
    enabled,
    vertical: 'bus',
    filters: { userId },
    fetchPage: fetchBusPage,
    mapItem: mapBusToCard,
  })
}
