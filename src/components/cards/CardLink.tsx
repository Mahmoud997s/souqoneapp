import React, { useCallback } from 'react'
import { router } from 'expo-router'
import { detailRoute } from '../../navigation/listingRoutes'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { ListingCard, type ListingCardProps } from './ListingCard'
import { OperatorCard } from './OperatorCard'

interface CardLinkProps {
  item: UnifiedCardItem
  /** 'row' in a row that swipes, 'small' two beside each other. */
  size?: 'large' | 'row' | 'small'
  /** For a large card. An operator's card is about the person, so it always shows them. */
  seller?: ListingCardProps['seller']
}

/** The card of any section, opening its own page: for the lists that mix sections. */
export const CardLink = React.memo(function CardLink({ item, size = 'large', seller }: CardLinkProps) {
  const { contactEntityType, id } = item
  const open = useCallback(() => router.push(detailRoute(contactEntityType, id)), [contactEntityType, id])

  if (contactEntityType === 'OPERATOR_LISTING') return <OperatorCard item={item} onPress={open} />
  if (size !== 'large') return <ListingCard item={item} onPress={open} size={size} />
  return <ListingCard item={item} onPress={open} seller={seller} />
})
