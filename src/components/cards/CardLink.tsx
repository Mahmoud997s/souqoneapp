import React, { useCallback } from 'react'
import { router } from 'expo-router'
import { detailRoute } from '../../navigation/listingRoutes'
import { similarRowParams } from '../../navigation/similarRowRoute'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { ListingCard, type ListingCardProps } from './ListingCard'
import { OperatorCard } from './OperatorCard'

interface CardLinkProps {
  item: UnifiedCardItem
  /** 'row' in a row that swipes. */
  size?: 'large' | 'row'
  /** For a large card. An operator's card is about the person, so it always shows them. */
  seller?: ListingCardProps['seller']
  /** In a similar row: the row's serving and the card's place, for the opened page's events. */
  servingId?: string
  position?: number
}

/** The card of any section, opening its own page: for the lists that mix sections. */
export const CardLink = React.memo(function CardLink(props: CardLinkProps) {
  const { item, size = 'large', seller, servingId, position } = props
  const { contactEntityType, id } = item
  const open = useCallback(() => {
    const from = servingId !== undefined && position !== undefined ? similarRowParams({ servingId, position }) : undefined
    router.push(detailRoute(contactEntityType, id, from))
  }, [contactEntityType, id, servingId, position])

  if (contactEntityType === 'OPERATOR_LISTING') return <OperatorCard item={item} onPress={open} />
  if (size === 'row') return <ListingCard item={item} onPress={open} size={size} />
  return <ListingCard item={item} onPress={open} seller={seller} />
})
