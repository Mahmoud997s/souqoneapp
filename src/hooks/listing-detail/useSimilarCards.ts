import { useQuery } from '@tanstack/react-query'
import { busesApi } from '../../api/buses'
import { equipmentApi } from '../../api/equipment'
import { listingsApi } from '../../api/listings'
import { partsApi } from '../../api/parts'
import { servicesApi } from '../../api/services'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { busQueryKeys } from '../../utils/listing-detail/busQueryKeys'
import { equipmentQueryKeys } from '../../utils/listing-detail/equipmentQueryKeys'
import { getDetailErrorKind } from '../../utils/listing-detail/getDetailErrorKind'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../utils/mappers'

/** The sections whose ads have similar ones. The server has none for operators. */
export type SimilarSection = 'car' | 'bus' | 'equipment' | 'part' | 'service'

interface SimilarSource {
  queryKey: (id: string) => readonly unknown[]
  load: (id: string) => Promise<UnifiedCardItem[]>
}

const SOURCES: Record<SimilarSection, SimilarSource> = {
  car: {
    queryKey: (id) => ['listing-similar', id],
    load: async (id) => (await listingsApi.getSimilar(id)).data.map(mapListingToCard),
  },
  bus: {
    queryKey: busQueryKeys.similar,
    load: async (id) => (await busesApi.getSimilar(id)).data.map(mapBusToCard),
  },
  equipment: {
    queryKey: equipmentQueryKeys.similar,
    load: async (id) => (await equipmentApi.getSimilar(id)).data.map(mapEquipmentToCard),
  },
  part: {
    queryKey: (id) => ['part-similar', id],
    load: async (id) => (await partsApi.getSimilar(id)).data.map(mapPartToCard),
  },
  service: {
    queryKey: (id) => ['service-similar', id],
    load: async (id) => (await servicesApi.getSimilar(id)).data.map(mapServiceToCard),
  },
}

/** As long as the server keeps its own answer. */
const STALE_AFTER_MS = 5 * 60 * 1000

/** The ads like this one, as cards. They become cards once, when they arrive, so a card is not drawn again with its page. */
export function useSimilarCards(section: SimilarSection, id: string) {
  const { queryKey, load } = SOURCES[section]
  return useQuery({
    queryKey: queryKey(id),
    queryFn: async () => {
      try {
        return await load(id)
      } catch (error) {
        // The ad itself is hidden or deleted: its owner still sees the page, with nothing similar under it.
        if (getDetailErrorKind(error) === 'notFound') return []
        throw error
      }
    },
    enabled: id !== '',
    staleTime: STALE_AFTER_MS,
  })
}
