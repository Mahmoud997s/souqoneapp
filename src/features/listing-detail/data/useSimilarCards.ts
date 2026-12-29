import { useQuery } from '@tanstack/react-query'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { listingsApi } from '../../../api/listings'
import { partsApi } from '../../../api/parts'
import { servicesApi } from '../../../api/services'
import type { BusListing } from '../../../types/bus.types'
import type { EquipmentListing, OperatorListing } from '../../../types/equipment.types'
import type { Listing, Part, Service } from '../../../types/listing.types'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { busQueryKeys } from '../../../utils/query-keys/busQueryKeys'
import { listingKeys } from '../../../utils/query-keys/carQueryKeys'
import { equipmentQueryKeys } from '../../../utils/query-keys/equipmentQueryKeys'
import { fieldsOf, textField } from '../../../utils/fields'
import { getDetailErrorKind } from '../../../utils/listing-detail/getDetailErrorKind'
import { operatorQueryKeys } from '../../../utils/query-keys/operatorQueryKeys'
import { partQueryKeys } from '../../../utils/query-keys/partQueryKeys'
import { sectionSuggestionKeys } from '../../../utils/query-keys/sectionSuggestionKeys'
import { serviceQueryKeys } from '../../../utils/query-keys/serviceQueryKeys'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../../utils/mappers'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'

/** The sections whose ads have similar ones. */
export type SimilarSection = 'car' | 'bus' | 'equipment' | 'part' | 'service' | 'operator'

/** The row under an ad, as the server served it. */
export interface SimilarRow {
  cards: UnifiedCardItem[]
  /** Which serving the cards came with, for their events; null from a server that does not count them. */
  servingId: string | null
  /** None of them is close to the ad: they are only other ads of its section. */
  isOnlyRelated: boolean
}

const EMPTY_ROW: SimilarRow = { cards: [], servingId: null, isOnlyRelated: false }

/** Each row of the answer is the section's own row, which also says how close it is and its serving. */
function similarRow<T extends object>(rows: readonly T[], toCard: (row: T) => UnifiedCardItem): SimilarRow {
  if (rows.length === 0) return EMPTY_ROW
  const served = rows.map(fieldsOf)
  return {
    cards: rows.map(toCard),
    servingId: textField(served[0].servingId) ?? null,
    isOnlyRelated: served.every((row) => row.similarity === 'related'),
  }
}

interface SimilarSource {
  queryKey: (id: string) => readonly unknown[]
  load: (id: string) => Promise<SimilarRow>
}

const SOURCES: Record<SimilarSection, SimilarSource> = {
  car: {
    queryKey: listingKeys.similar,
    load: async (id) => similarRow((await listingsApi.getSimilar(id)).data, mapListingToCard),
  },
  bus: {
    queryKey: busQueryKeys.similar,
    load: async (id) => similarRow((await busesApi.getSimilar(id)).data, mapBusToCard),
  },
  equipment: {
    queryKey: equipmentQueryKeys.similar,
    load: async (id) => similarRow((await equipmentApi.getSimilar(id)).data, mapEquipmentToCard),
  },
  part: {
    queryKey: partQueryKeys.similar,
    load: async (id) => similarRow((await partsApi.getSimilar(id)).data, mapPartToCard),
  },
  service: {
    queryKey: serviceQueryKeys.similar,
    load: async (id) => similarRow((await servicesApi.getSimilar(id)).data, mapServiceToCard),
  },
  operator: {
    queryKey: operatorQueryKeys.similar,
    load: async (id) => similarRow((await equipmentApi.getSimilarOperators(id)).data, mapOperatorToCard),
  },
}

/** The newest ads of a section, offered where the asked one is gone. */
const LATEST: Record<SimilarSection, () => Promise<UnifiedCardItem[]>> = {
  car: async () =>
    parseListEnvelope<Listing>((await listingsApi.getAll({ limit: 8 })).data).items.map(mapListingToCard),
  bus: async () => parseListEnvelope<BusListing>((await busesApi.getAll({ limit: 8 })).data).items.map(mapBusToCard),
  equipment: async () =>
    parseListEnvelope<EquipmentListing>((await equipmentApi.getAll({ limit: 8 })).data).items.map(mapEquipmentToCard),
  part: async () => parseListEnvelope<Part>((await partsApi.getAll({ limit: 8 })).data).items.map(mapPartToCard),
  service: async () =>
    parseListEnvelope<Service>((await servicesApi.getAll({ limit: 8 })).data).items.map(mapServiceToCard),
  operator: async () =>
    parseListEnvelope<OperatorListing>((await equipmentApi.getOperators({ limit: 8 })).data).items.map(mapOperatorToCard),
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
        if (getDetailErrorKind(error) === 'notFound') return EMPTY_ROW
        throw error
      }
    },
    enabled: id !== '',
    staleTime: STALE_AFTER_MS,
  })
}

/** Nothing while they load or when they cannot be read: they are only an offer. */
export function useSectionSuggestions(section: SimilarSection) {
  const load = LATEST[section]
  return useQuery({
    queryKey: sectionSuggestionKeys.latest(section),
    queryFn: load,
    staleTime: STALE_AFTER_MS,
  })
}
