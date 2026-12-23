import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useAuthStore } from '../../store/authStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { getCardImages } from '../../utils/cardItemHelpers'
import { formatDate } from '../../utils/format'
import { isOwnListing } from '../../utils/isOwnListing'
import { getListingLocationText, nearestPlaceName } from '../../utils/listingLocation'
import { largeCardLayout } from './largeCardLayout'
import { getCardModel } from './model/cardModel'
import { endedStatusLabel } from './model/cardStatus'
import { CardFavoriteButton } from './parts/CardFavoriteButton'
import { CardMark } from './parts/CardMark'
import { CardPhoto } from './parts/CardPhoto'
import { CardPlaceRow } from './parts/CardPlaceRow'
import { CardSellerRow } from './parts/CardSellerRow'
import { CardStatusOverlay } from './parts/CardStatusOverlay'
import { DRAWN_ONLY } from './parts/drawnOnly'
import { LargeCardFacts } from './parts/LargeCardFacts'
import { OwnerCardFooter, OwnerHiddenReason, type CardOwner } from './parts/OwnerCardFooter'
import { OwnerStatusMark } from './parts/OwnerStatusMark'
import { RowCardFacts } from './parts/RowCardFacts'
import { rowCardLayout } from './rowCardLayout'

interface ListingCardBasics {
  item: UnifiedCardItem
  /** Keep it the same function between draws, or the card is drawn again with its list. */
  onPress: () => void
}

interface LargeCardProps extends ListingCardBasics {
  size?: 'large'
  /** 'hidden' where the page already says who sells (a seller's profile), and in search. */
  seller?: 'shown' | 'hidden'
  /** My listings: the status in the heart's place, and the owner's buttons in the seller's. */
  owner?: CardOwner
}

/** In a row that swipes. Only my listings draws one. */
interface RowCardProps extends ListingCardBasics {
  size: 'row'
  seller?: undefined
  owner: CardOwner
}

export type ListingCardProps = LargeCardProps | RowCardProps

const LAYOUTS = { large: largeCardLayout, row: rowCardLayout } as const

/**
 * The listing card of every section (his drawing, Dec 22). The sections differ in what
 * `getCardModel` says, never in how the card is drawn.
 *
 * The whole card opens the listing: one button lies under everything, what is drawn over it
 * lets touches through, and the heart, share, chat and the owner's buttons are buttons of their own.
 */
export const ListingCard = React.memo(function ListingCard({
  item,
  onPress,
  size = 'large',
  seller = 'shown',
  owner,
}: ListingCardProps) {
  const viewerId = useAuthStore((s) => s.user?.id)
  const isOwn = owner !== undefined || isOwnListing(item, viewerId)
  const model = getCardModel(item)
  const images = getCardImages(item)
  const place = getListingLocationText(item)
  const endedLabel = owner ? null : endedStatusLabel(item.status)
  const hiddenReason = owner?.state.hiddenReason
  const layout = LAYOUTS[size]

  return (
    <View testID="listing-card" style={layout.card}>
      <Pressable
        testID="listing-card-open"
        accessibilityRole="button"
        accessibilityLabel={listingCardAccessibilityLabel({
          title: model.title,
          priceLabel: model.priceLabel,
          negotiable: model.isNegotiable,
          place,
          status: owner ? owner.state.status.label : endedLabel,
        })}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
      <View style={layout.photo} {...DRAWN_ONLY}>
        <CardPhoto
          uri={images[0]}
          count={item.imageCount ?? images.length}
          placeholderIcon={model.placeholderIcon}
          size={size}
          isFaded={owner?.state.isFaded === true}
        />
        {endedLabel && <CardStatusOverlay label={endedLabel} />}
        {model.mark && <CardMark label={model.mark} size={size} />}
        {owner && <OwnerStatusMark status={owner.state.status} size={size} />}
      </View>
      <View style={layout.body} pointerEvents="box-none">
        <View {...DRAWN_ONLY}>
          {size === 'large' ? (
            <LargeCardFacts model={model} timeLabel={item.createdAt ? formatDate(item.createdAt) : ''} />
          ) : (
            <RowCardFacts model={model} />
          )}
        </View>
        {hiddenReason && <OwnerHiddenReason reason={hiddenReason} size={size} />}
        <View style={layout.lastRow} pointerEvents="box-none">
          {owner ? (
            <OwnerCardFooter owner={owner} title={model.title} size={size}>
              {place ? <CardPlaceRow place={size === 'large' ? place : nearestPlaceName(place)} /> : null}
            </OwnerCardFooter>
          ) : (
            <CardSellerRow item={item} model={model} place={place} showsSeller={seller === 'shown'} isOwn={isOwn} />
          )}
        </View>
      </View>
      {!isOwn && (
        <CardFavoriteButton
          entityType={model.entityType}
          id={item.id}
          title={model.title}
          isFavorite={item.isFavorite === true}
        />
      )}
    </View>
  )
})
