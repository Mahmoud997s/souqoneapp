import { servicesApi } from '../../api/services'
import type { ServicesQuery } from '../../types/contracts/servicesQuery'
import { Service } from '../../types/listing.types'
import { mapServiceToCard } from '../../utils/mappers'
import { PublicProfileApiPage, usePublicProfilePagedVertical } from './usePublicProfilePagedVertical'

function fetchServicePage(params: ServicesQuery): Promise<PublicProfileApiPage<Service>> {
  return servicesApi.getAll(params).then((response) => response.data)
}

export function usePublicProfileServices(userId: string, enabled = true) {
  return usePublicProfilePagedVertical<Service, ServicesQuery>({
    userId,
    enabled,
    vertical: 'service',
    filters: { userId },
    fetchPage: fetchServicePage,
    mapItem: mapServiceToCard,
  })
}
