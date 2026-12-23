import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../../utils/mappers'
import { cardImageUrl } from '../../../utils/cardImageUrl'
import { getCardImages } from '../../../utils/cardItemHelpers'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import type { HomeFeedCard as HomeFeedCardPayload, HomeFeedEntityType, HomeFeedListing } from '../api/homeFeedTypes'

const MAPPERS: Record<HomeFeedEntityType, (raw: any) => UnifiedCardItem> = {
  CAR: mapListingToCard,
  BUS: mapBusToCard,
  EQUIPMENT: mapEquipmentToCard,
  PART: mapPartToCard,
  SERVICE: mapServiceToCard,
  OPERATOR: mapOperatorToCard,
}

/**
 * The home card is the section's own list row (contract R3), so the
 * section's own mapper and card draw it, exactly as on the section's page.
 * A card the mapper can't read draws nothing rather than crash the list.
 */
export function mapHomeCard(entityType: HomeFeedEntityType, card: HomeFeedCardPayload): UnifiedCardItem | null {
  if (!card) return null
  if (mappedCards.has(card)) return mappedCards.get(card) ?? null
  const mapped = mapFresh(entityType, card)
  mappedCards.set(card, mapped)
  return mapped
}

/**
 * Each card the server sent is mapped once: a recycled cell that shows the same card
 * again, and the image prefetch, reuse the same result. Cards are never changed in
 * place (a new page or a refresh brings new objects), so the cache can't go stale,
 * and it lets go of a card once the feed drops it.
 */
const mappedCards = new WeakMap<HomeFeedCardPayload, UnifiedCardItem | null>()

function mapFresh(entityType: HomeFeedEntityType, card: HomeFeedCardPayload): UnifiedCardItem | null {
  const mapper = MAPPERS[entityType]
  if (!mapper) return null
  try {
    const mapped = mapper(card)
    return mapped && mapped.id ? mapped : null
  } catch {
    return null
  }
}

/** The very address the card asks for (its photo at the size it is drawn), so a photo loaded early is the one that shows. */
export function homeCardPhotoUrl({ entityType, card }: HomeFeedListing, size: 'large' | 'small'): string | undefined {
  const item = mapHomeCard(entityType, card)
  if (!item) return undefined
  if (entityType === 'OPERATOR') {
    const person = item.profileImageUrl || item.sellerAvatarUrl
    return person ? cardImageUrl(person, 'avatar') : undefined
  }
  const photo = getCardImages(item)[0]
  return photo && cardImageUrl(photo, size)
}
