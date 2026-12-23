import React from 'react'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import { nearestPlaceName } from '../../../utils/listingLocation'
import type { CardSize } from '../cardSize'
import type { ListingCardModel } from '../model/cardModel'
import { CardPlaceRow } from './CardPlaceRow'
import { CardSellerRow } from './CardSellerRow'
import { OwnerCardFooter, type CardOwner } from './OwnerCardFooter'
import { RowCardPlace } from './RowCardPlace'
import { SmallCardPlace } from './SmallCardPlace'

interface CardLastRowProps {
  item: UnifiedCardItem
  model: ListingCardModel
  place: string
  size: CardSize
  showsSeller: boolean
  /** The viewer's own listing: nobody to chat with. */
  isOwn: boolean
  /** In my listings, on a large card or one in a row. */
  owner?: CardOwner
}

/** The end of the card: who sells it and where, as much as its size has room for, or the owner's buttons. */
export function CardLastRow({ item, model, place, size, showsSeller, isOwn, owner }: CardLastRowProps) {
  if (owner && (size === 'large' || size === 'row')) {
    return (
      <OwnerCardFooter owner={owner} title={model.title} size={size}>
        {place ? <CardPlaceRow place={size === 'large' ? place : nearestPlaceName(place)} /> : null}
      </OwnerCardFooter>
    )
  }
  switch (size) {
    case 'large':
      return <CardSellerRow item={item} model={model} place={place} showsSeller={showsSeller} isOwn={isOwn} />
    case 'small':
      return <SmallCardPlace place={place} />
    default:
      return <RowCardPlace model={model} place={place} />
  }
}
