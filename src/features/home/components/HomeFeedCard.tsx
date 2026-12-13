import React, { memo, useCallback, useMemo } from 'react'
import { router } from 'expo-router'
import { CarCard } from '../../../components/cars/CarCard'
import { BusCard } from '../../../components/buses/BusCard'
import { EquipCard } from '../../../components/cards/EquipCard'
import { PartCard } from '../../../components/parts/PartCard'
import { ServiceCard } from '../../../components/services/ServiceCard'
import { OperatorCard } from '../../../components/cards/OperatorCard'
import { detailRoute } from '../../../navigation/listingRoutes'
import { viaHomeFeed, type HomeFeedVia } from '../../../navigation/listingSheetTransition'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../../utils/mappers'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { HomeCardMotion } from '../motion/HomeCardMotion'
import type { HomeFeedCard as HomeFeedCardPayload, HomeFeedEntityType } from '../api/homeFeedTypes'

/** Contract entityType → the app's route entity type. */
export const HOME_ROUTE_ENTITY: Record<HomeFeedEntityType, string> = {
  CAR: 'LISTING',
  BUS: 'BUS_LISTING',
  EQUIPMENT: 'EQUIPMENT_LISTING',
  PART: 'SPARE_PART',
  SERVICE: 'CAR_SERVICE',
  OPERATOR: 'OPERATOR_LISTING',
}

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
  const mapper = MAPPERS[entityType]
  if (!mapper || !card) return null
  try {
    const mapped = mapper(card)
    return mapped && mapped.id ? mapped : null
  } catch {
    return null
  }
}

export type HomeFeedCardSize = 'large' | 'small' | 'micro'

export interface HomeFeedCardProps {
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCardPayload
  /**
   * large: the full card at full width. small: the compact half-width card.
   * micro: the strips' compact card. An operator draws its own card: the full-width
   * row, or the narrower slider card with `operatorLayout="strip"`.
   */
  size: HomeFeedCardSize
  /** Large cards only: the photo height. */
  imageHeight?: number
  /** Micro cards only: a place line under the title (the nearby services strip). */
  showLocation?: boolean
  operatorLayout?: 'row' | 'strip'
  /** Where the card sits, carried to the listing page for its events: the feed or a strip. */
  feedSource?: HomeFeedVia
}

export const HomeFeedCard = memo(function HomeFeedCard({
  entityType,
  id,
  card,
  size,
  imageHeight,
  showLocation,
  operatorLayout = 'row',
  feedSource = 'home',
}: HomeFeedCardProps) {
  const item = useMemo(() => mapHomeCard(entityType, card), [entityType, card])
  const onPress = useCallback(() => {
    router.push(viaHomeFeed(detailRoute(HOME_ROUTE_ENTITY[entityType], id), feedSource))
  }, [entityType, id, feedSource])

  if (!item) return null

  let body: React.ReactElement | null = null
  if (entityType === 'OPERATOR') {
    body = <OperatorCard item={item} onPress={onPress} fullWidth layout={operatorLayout} maxChips={3} />
  } else {
    const common =
      size === 'large'
        ? {
            item,
            onPress,
            fullWidth: true,
            imageHeight,
            maxChips: 3,
            disableImageSwipe: true,
            titleNumberOfLines: 1,
          }
        : { item, onPress, variant: size, showLocation }
    switch (entityType) {
      case 'CAR':
        body = <CarCard {...common} />
        break
      case 'BUS':
        body = <BusCard {...common} />
        break
      case 'EQUIPMENT':
        body = <EquipCard {...common} />
        break
      case 'PART':
        body = <PartCard {...common} />
        break
      case 'SERVICE':
        body = <ServiceCard {...common} />
        break
    }
  }
  if (!body) return null
  // Plan 6.6: every home card enters and answers the finger the same way.
  return <HomeCardMotion motionKey={`${entityType}:${id}`}>{body}</HomeCardMotion>
})
