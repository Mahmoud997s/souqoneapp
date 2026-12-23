import React, { useCallback } from 'react'
import { router } from 'expo-router'
import { detailRoute } from '../../navigation/listingRoutes'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { ListingCard, type ListingCardProps } from './ListingCard'
import { OperatorCard } from './OperatorCard'

interface CardLinkProps {
  item: UnifiedCardItem
  /** An operator's card is about the person, so it always shows them. */
  seller?: ListingCardProps['seller']
}

/** The card of any section, opening its own page: for the lists that mix sections. */
export const CardLink = React.memo(function CardLink({ item, seller }: CardLinkProps) {
  const { contactEntityType, id } = item
  const open = useCallback(() => router.push(detailRoute(contactEntityType, id)), [contactEntityType, id])

  return contactEntityType === 'OPERATOR_LISTING' ? (
    <OperatorCard item={item} onPress={open} />
  ) : (
    <ListingCard item={item} onPress={open} seller={seller} />
  )
})
