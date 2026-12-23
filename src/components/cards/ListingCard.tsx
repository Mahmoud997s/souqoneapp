import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Colors } from '../../constants/colors'
import { useAuthStore } from '../../store/authStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { getCardImages } from '../../utils/cardItemHelpers'
import { formatDate } from '../../utils/format'
import { isOwnListing } from '../../utils/isOwnListing'
import { getListingLocationText } from '../../utils/listingLocation'
import { largeCardLayout } from './largeCardLayout'
import { getCardModel } from './model/cardModel'
import { endedStatusLabel } from './model/cardStatus'
import { CardFavoriteButton } from './parts/CardFavoriteButton'
import { CardMark } from './parts/CardMark'
import { CardPhoto } from './parts/CardPhoto'
import { CardPriceRow } from './parts/CardPriceRow'
import { CardSellerRow } from './parts/CardSellerRow'
import { CardSpecsGrid } from './parts/CardSpecsGrid'
import { DRAWN_ONLY } from './parts/drawnOnly'
import { CardStatusOverlay } from './parts/CardStatusOverlay'
import { CardText } from './parts/CardText'

export interface ListingCardProps {
  item: UnifiedCardItem
  /** Keep it the same function between draws, or the card is drawn again with its list. */
  onPress: () => void
  /** 'hidden' where the page already says who sells (a seller's profile), and in search. */
  seller?: 'shown' | 'hidden'
}

/**
 * The listing card of every section (his drawing, Dec 22). The sections differ in what
 * `getCardModel` says, never in how the card is drawn.
 *
 * The whole card opens the listing: one button lies under everything, what is drawn over it
 * lets touches through, and the heart, share and chat are buttons of their own.
 */
export const ListingCard = React.memo(function ListingCard({ item, onPress, seller = 'shown' }: ListingCardProps) {
  const viewerId = useAuthStore((s) => s.user?.id)
  const isOwn = isOwnListing(item, viewerId)
  const model = getCardModel(item)
  const images = getCardImages(item)
  const place = getListingLocationText(item)
  const endedLabel = endedStatusLabel(item.status)

  return (
    <View testID="listing-card" style={largeCardLayout.card}>
      <Pressable
        testID="listing-card-open"
        accessibilityRole="button"
        accessibilityLabel={listingCardAccessibilityLabel({
          title: model.title,
          priceLabel: model.priceLabel,
          negotiable: model.isNegotiable,
          place,
          status: endedLabel,
        })}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
      <View style={largeCardLayout.photo} {...DRAWN_ONLY}>
        <CardPhoto uri={images[0]} count={item.imageCount ?? images.length} placeholderIcon={model.placeholderIcon} />
        {endedLabel && <CardStatusOverlay label={endedLabel} />}
        {model.mark && <CardMark label={model.mark} />}
      </View>
      <View style={largeCardLayout.body} pointerEvents="box-none">
        <View {...DRAWN_ONLY}>
          <CardPriceRow
            priceLabel={model.priceLabel}
            isNegotiable={model.isNegotiable}
            timeLabel={item.createdAt ? formatDate(item.createdAt) : ''}
          />
          <CardText testID="card-title" style={[s.title, largeCardLayout.title]}>{model.title}</CardText>
          {model.specs.length > 0 && (
            <View style={largeCardLayout.specs}>
              <CardSpecsGrid specs={model.specs} />
            </View>
          )}
        </View>
        <View style={largeCardLayout.seller} pointerEvents="box-none">
          <CardSellerRow item={item} model={model} place={place} showsSeller={seller === 'shown'} isOwn={isOwn} />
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

const s = StyleSheet.create({
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 16,
    lineHeight: 24,
    color: Colors.cardTitle,
  },
})
