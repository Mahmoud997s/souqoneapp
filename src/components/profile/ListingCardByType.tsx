import React from 'react'
import { CarCard } from '../cars/CarCard'
import { BusCard } from '../buses/BusCard'
import { EquipCard } from '../cards/EquipCard'
import { PartCard } from '../parts/PartCard'
import { ServiceCard } from '../services/ServiceCard'
import { UnifiedCardItem } from '../../types/unified-card.types'
import { PublicProfileListingVertical } from '../../hooks/public-profile/publicProfileKeys'

export type ProfileListingVertical = PublicProfileListingVertical

export interface ListingCardByTypeProps {
  vertical: ProfileListingVertical
  item: UnifiedCardItem
  onPress: () => void
  fullWidth?: boolean
}

export function ListingCardByType({ vertical, item, onPress, fullWidth = true }: ListingCardByTypeProps) {
  switch (vertical) {
    case 'car':
      return <CarCard item={item} onPress={onPress} fullWidth={fullWidth} />
    case 'bus':
      return <BusCard item={item} onPress={onPress} fullWidth={fullWidth} />
    case 'equipment':
      return <EquipCard item={item} onPress={onPress} fullWidth={fullWidth} />
    case 'part':
      return <PartCard item={item} onPress={onPress} fullWidth={fullWidth} />
    case 'service':
      return <ServiceCard item={item} onPress={onPress} fullWidth={fullWidth} />
  }
}
