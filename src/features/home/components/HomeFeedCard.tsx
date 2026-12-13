import React, { memo, useCallback, useMemo } from 'react'
import { router } from 'expo-router'
import { CarCard } from '../../../components/cars/CarCard'
import { BusCard } from '../../../components/buses/BusCard'
import { EquipCard } from '../../../components/cards/EquipCard'
import { PartCard } from '../../../components/parts/PartCard'
import { ServiceCard } from '../../../components/services/ServiceCard'
import { OperatorCard } from '../../../components/cards/OperatorCard'
import { detailRoute } from '../../../navigation/listingRoutes'
import {
  mapBusToCard,
  mapEquipmentToCard,
  mapListingToCard,
  mapOperatorToCard,
  mapPartToCard,
  mapServiceToCard,
} from '../../../utils/mappers'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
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

export interface HomeFeedCardProps {
  entityType: HomeFeedEntityType
  id: string
  card: HomeFeedCardPayload
  /** Large card: full width with a tall image. Small: half width, short body. */
  size: 'large' | 'small'
  imageHeight: number
}

export const HomeFeedCard = memo(function HomeFeedCard({ entityType, id, card, size, imageHeight }: HomeFeedCardProps) {
  const item = useMemo(() => mapHomeCard(entityType, card), [entityType, card])
  const onPress = useCallback(() => {
    router.push(detailRoute(HOME_ROUTE_ENTITY[entityType], id))
  }, [entityType, id])

  if (!item) return null
  const compactBody = size === 'small'

  if (entityType === 'OPERATOR') {
    return <OperatorCard item={item} onPress={onPress} fullWidth compactBody={compactBody} maxChips={3} />
  }

  const common = {
    item,
    onPress,
    fullWidth: true,
    imageHeight,
    compactBody,
    maxChips: 3,
    disableImageSwipe: true,
    titleNumberOfLines: 1,
  }
  switch (entityType) {
    case 'CAR':
      return <CarCard {...common} />
    case 'BUS':
      return <BusCard {...common} />
    case 'EQUIPMENT':
      return <EquipCard {...common} />
    case 'PART':
      return <PartCard {...common} />
    case 'SERVICE':
      return <ServiceCard {...common} />
    default:
      return null
  }
})
