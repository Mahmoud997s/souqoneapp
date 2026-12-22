import { partsApi } from '../../api/parts'
import type { PartsQueryContract } from '../../types/contracts/partsQuery'
import { Part } from '../../types/listing.types'
import { mapPartToCard } from '../../utils/mappers'
import { PublicProfileApiPage, usePublicProfilePagedVertical } from './usePublicProfilePagedVertical'

function fetchPartPage(params: PartsQueryContract): Promise<PublicProfileApiPage<Part>> {
  return partsApi.getAll(params).then((response) => response.data)
}

export function usePublicProfileParts(userId: string, enabled = true) {
  return usePublicProfilePagedVertical<Part, PartsQueryContract>({
    userId,
    enabled,
    vertical: 'part',
    filters: { sellerId: userId },
    fetchPage: fetchPartPage,
    mapItem: mapPartToCard,
  })
}
