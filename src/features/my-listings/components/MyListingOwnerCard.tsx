import React, { useCallback, useMemo } from 'react'
import { useAuthStore } from '../../../store/authStore'
import type { MyListingCardHandlers, MyListingItem } from '../../../types/my-listings.types'
import { ownerCardState } from '../../../utils/listing-status/ownerCardState'
import type { OwnerCardSize } from '../../../components/cards/cardSize'
import { ListingCard } from '../../../components/cards/ListingCard'
import { OperatorCard } from '../../../components/cards/OperatorCard'
import type { CardOwner } from '../../../components/cards/parts/OwnerCardFooter'

interface MyListingOwnerCardProps extends Pick<MyListingCardHandlers, 'onOpen' | 'onEdit' | 'onMenu'> {
  item: MyListingItem
  /** An operator's card has one size. */
  size: OwnerCardSize
  isBusy: boolean
}

/**
 * One of the owner's listings. The merge hands back the same item while its server row is
 * unchanged, and the screen's handlers are stable, so a card draws again only for its own row.
 */
export const MyListingOwnerCard = React.memo(function MyListingOwnerCard({
  item,
  size,
  isBusy,
  onOpen,
  onEdit,
  onMenu,
}: MyListingOwnerCardProps) {
  const isAccountLeaving = useAuthStore((s) => Boolean(s.user?.deletionScheduledAt))
  const open = useCallback(() => onOpen(item), [onOpen, item])
  const owner = useMemo<CardOwner>(
    () => ({
      state: ownerCardState(item, isAccountLeaving),
      isBusy,
      onEdit: () => onEdit(item),
      onMenu: () => onMenu(item),
    }),
    [item, isAccountLeaving, isBusy, onEdit, onMenu],
  )

  if (!item.mapped) return null
  return item.entityType === 'operator' ? (
    <OperatorCard item={item.mapped} onPress={open} owner={owner} />
  ) : (
    <ListingCard item={item.mapped} onPress={open} size={size} owner={owner} />
  )
})
