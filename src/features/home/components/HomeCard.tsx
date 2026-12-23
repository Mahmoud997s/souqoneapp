import React, { memo, useCallback } from 'react'
import { router } from 'expo-router'
import { ListingCard } from '../../../components/cards/ListingCard'
import { OperatorCard } from '../../../components/cards/OperatorCard'
import { detailRoute } from '../../../navigation/listingRoutes'
import { viaHomeFeed, type HomeFeedVia } from '../../../navigation/listingSheetTransition'
import type { UnifiedCardItem } from '../../../types/unified-card.types'
import type { HomeFeedListing } from '../api/homeFeedTypes'
import { mapHomeCard } from '../utils/homeCardMapping'

interface HomeCardLook {
  /** An operator has one card, as wide as the room it is given. */
  size: 'large' | 'small' | 'row' | 'featured'
  /** Where the card stands: in the feed, or in one of the parts above it. The listing's page counts its visit by it. */
  via: HomeFeedVia
}

/** Any listing of the home, drawn by the app's own card. Drawn again only when its listing changes. */
export const HomeCard = memo(function HomeCard({ listing, ...look }: HomeCardLook & { listing: HomeFeedListing }) {
  const item = mapHomeCard(listing.entityType, listing.card)
  return item && <MappedCard item={item} {...look} />
})

function MappedCard({ item, size, via }: HomeCardLook & { item: UnifiedCardItem }) {
  const { contactEntityType, id } = item
  const open = useCallback(
    () => router.push(viaHomeFeed(detailRoute(contactEntityType, id), via)),
    [contactEntityType, id, via],
  )
  if (contactEntityType === 'OPERATOR_LISTING') return <OperatorCard item={item} onPress={open} />
  if (size === 'large') return <ListingCard item={item} onPress={open} />
  if (size === 'row') return <ListingCard item={item} onPress={open} size="row" />
  return <ListingCard item={item} onPress={open} size={size} />
}
