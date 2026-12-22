import React from 'react'
import { MyListingItem, MyListingEntityType } from '../../../types/my-listings.types'
import { OwnerCardActions, OwnerCardBusyAction } from './OwnerCardActions'
import { getMyListingStatusBadgeForItem } from './myListingStatusBadge'
import { extractModerationHiddenInfo } from '../../../utils/moderationErrors'
import { CarCard } from '../../cars/CarCard'
import { BusCard } from '../../buses/BusCard'
import { EquipCard } from '../../cards/EquipCard'
import { PartCard } from '../../parts/PartCard'
import { ServiceCard } from '../../services/ServiceCard'
import { OperatorCard } from '../../cards/OperatorCard'

const STATUS_CHANGE_ENTITIES: readonly MyListingEntityType[] = ['car', 'bus', 'equipment', 'part', 'service', 'operator']

export interface MyListingOwnerCardProps {
  item: MyListingItem
  onView: (item: MyListingItem) => void
  onEdit: (item: MyListingItem) => void
  onDelete: (item: MyListingItem) => void
  onStatusChange?: (item: MyListingItem) => void
  onCancelDeletionRequest?: (item: MyListingItem) => void
  isEditSupported: boolean
  busyAction?: OwnerCardBusyAction
  fullWidth?: boolean
  imageHeight?: number
  compactBody?: boolean
}

function MyListingOwnerCardComponent({
  item,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
  onCancelDeletionRequest,
  isEditSupported,
  busyAction = null,
  fullWidth = false,
  imageHeight,
  compactBody = false,
}: MyListingOwnerCardProps) {
  const canChangeStatus = STATUS_CHANGE_ENTITIES.includes(item.entityType)
  const statusBadge = getMyListingStatusBadgeForItem(item)
  const rawModeration = extractModerationHiddenInfo(item.raw)
  const hiddenByModeration = item.hiddenByModeration ?? rawModeration.hiddenByModeration
  const moderationReason = item.moderationReason ?? rawModeration.moderationReason

  const ownerActions = (
    <OwnerCardActions
      isEditSupported={isEditSupported}
      canChangeStatus={canChangeStatus}
      statusBadge={statusBadge}
      hiddenByModeration={hiddenByModeration}
      moderationReason={moderationReason}
      pendingDeletionRequest={item.pendingDeletionRequest}
      busyAction={busyAction}
      onEdit={() => onEdit(item)}
      onDelete={() => onDelete(item)}
      onStatusChange={onStatusChange ? () => onStatusChange(item) : undefined}
      onCancelDeletionRequest={
        onCancelDeletionRequest ? () => onCancelDeletionRequest(item) : undefined
      }
    />
  )

  // normalizeAndMerge maps every card section; a row without a mapped card draws nothing.
  const mapped = item.mapped
  if (!mapped) return null

  switch (item.entityType) {
    case 'car':
      return (
        <CarCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          imageHeight={imageHeight}
          compactBody={compactBody}
          ownerActions={ownerActions}
          disableImageSwipe
        />
      )
    case 'bus':
      return (
        <BusCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          imageHeight={imageHeight}
          compactBody={compactBody}
          ownerActions={ownerActions}
          disableImageSwipe
        />
      )
    case 'equipment':
      return (
        <EquipCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          imageHeight={imageHeight}
          compactBody={compactBody}
          ownerActions={ownerActions}
          disableImageSwipe
        />
      )
    case 'part':
      return (
        <PartCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          imageHeight={imageHeight}
          compactBody={compactBody}
          ownerActions={ownerActions}
          disableImageSwipe
        />
      )
    case 'service':
      return (
        <ServiceCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          imageHeight={imageHeight}
          compactBody={compactBody}
          ownerActions={ownerActions}
          disableImageSwipe
        />
      )
    case 'operator':
      return (
        <OperatorCard
          item={mapped}
          onPress={() => onView(item)}
          fullWidth={fullWidth}
          compactBody={compactBody}
          ownerActions={ownerActions}
        />
      )
    case 'job':
    default:
      return null
  }
}

/**
 * One owner card in my listings. The merge hands back the same item while its server row is
 * unchanged, and the screen's handlers are stable, so a card draws again only for its own row.
 */
export const MyListingOwnerCard = React.memo(MyListingOwnerCardComponent)
