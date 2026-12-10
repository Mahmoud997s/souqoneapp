import { useQuery } from '@tanstack/react-query'
import { listingsApi } from '../api/listings'
import { busesApi } from '../api/buses'
import { equipmentApi } from '../api/equipment'
import { partsApi } from '../api/parts'
import { servicesApi } from '../api/services'
import { normalizeListingEntityType } from '../navigation/listingRoutes'
import {
  mapEntityToBannerListing,
  mergeBannerListing,
  type ChatBannerListing,
} from '../utils/chatEntityCard'
import type { ChatRoom } from '../types/listing.types'

const SUPPORTED = new Set([
  'LISTING',
  'BUS_LISTING',
  'EQUIPMENT_LISTING',
  'OPERATOR_LISTING',
  'SPARE_PART',
  'CAR_SERVICE',
])

async function fetchEntity(entityType: string, entityId: string, signal?: AbortSignal) {
  const config = { timeout: 15_000, signal }
  switch (entityType) {
    case 'BUS_LISTING':
      return (await busesApi.getById(entityId, config)).data
    case 'EQUIPMENT_LISTING':
      return (await equipmentApi.getById(entityId, config)).data
    case 'OPERATOR_LISTING':
      return (await equipmentApi.getOperatorById(entityId, config)).data
    case 'SPARE_PART':
      return (await partsApi.getById(entityId, config)).data
    case 'CAR_SERVICE':
      return (await servicesApi.getById(entityId, config)).data
    default:
      return (await listingsApi.getById(entityId, config)).data
  }
}

/**
 * The chat room payload only carries id/title/image for the listing (cars only, no price).
 * This loads the real listing from the same detail endpoints the detail screens use.
 */
export function useChatEntityCard(room: ChatRoom | undefined) {
  const rawType = room?.entityType
  const entityId = room?.entityId ?? room?.listing?.id
  const entityType = rawType ? normalizeListingEntityType(rawType) : undefined
  const supported =
    !!entityType && !!rawType && SUPPORTED.has(rawType.trim().toUpperCase()) && !!entityId

  const query = useQuery<ChatBannerListing | null>({
    queryKey: ['chat-entity-card', entityType, entityId],
    enabled: supported,
    staleTime: 60_000,
    retry: 1,
    queryFn: async ({ signal }) => {
      const raw = await fetchEntity(entityType as string, entityId as string, signal)
      return mapEntityToBannerListing(entityType as string, entityId as string, raw)
    },
  })

  return {
    listing: mergeBannerListing(room?.listing, query.data),
    isLoadingDetails: supported && query.isPending,
  }
}
