import React, { useCallback } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useAuthStore } from '../../store/authStore'
import { rememberCardPreview } from '../../store/cardPreviewStore'
import type { UnifiedCardItem } from '../../types/unified-card.types'
import { listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { formatDate } from '../../utils/format'
import { isOwnListing } from '../../utils/isOwnListing'
import { usePressShrink } from '../ui/motion/usePressShrink'
import { featuredCardLayout } from './featuredCardLayout'
import { largeCardLayout } from './largeCardLayout'
import { WANTED_MARK } from './model/cardMark'
import { getCardModel } from './model/cardModel'
import { endedStatusLabel } from './model/cardStatus'
import { CardFacts } from './parts/CardFacts'
import { CardFavoriteButton } from './parts/CardFavoriteButton'
import { CardFrame } from './parts/CardFrame'
import { CardLastRow } from './parts/CardLastRow'
import { CardMark } from './parts/CardMark'
import { CardPhoto } from './parts/CardPhoto'
import { CardShareButton } from './parts/CardShareButton'
import { CardStatusOverlay } from './parts/CardStatusOverlay'
import { DRAWN_ONLY } from './parts/drawnOnly'
import { FeaturedGlow } from './parts/FeaturedGlow'
import { OwnerHiddenReason, type CardOwner } from './parts/OwnerCardFooter'
import { OwnerStatusMark } from './parts/OwnerStatusMark'
import { QuickPickMark } from './parts/QuickPickMark'
import { rowCardLayout } from './rowCardLayout'
import { smallCardLayout } from './smallCardLayout'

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

/** In a row that swipes. */
interface RowCardProps extends ListingCardBasics {
  size: 'row'
  seller?: undefined
  owner?: CardOwner
}

/** In one of the home's own rows. It has no room for the seller. */
interface FeaturedCardProps extends ListingCardBasics {
  size: 'featured'
  /** It says so on its photo, and its edge and photo have their moving lights. */
  isQuickPick?: boolean
  seller?: undefined
  owner?: undefined
}

/** One of two beside each other. It has no room for the seller either. */
interface SmallCardProps extends ListingCardBasics {
  size: 'small'
  seller?: undefined
  owner?: undefined
}

type PlainCardProps = (LargeCardProps | RowCardProps | SmallCardProps) & { isQuickPick?: undefined }

export type ListingCardProps = PlainCardProps | FeaturedCardProps

const LAYOUTS = { large: largeCardLayout, row: rowCardLayout, featured: featuredCardLayout, small: smallCardLayout } as const
const HEARTS = { large: 'photo', row: 'rowPhoto', featured: 'featuredPhoto', small: 'smallPhoto' } as const
/** The wider the card, the less of itself it gives up under the finger. */
const PRESSED_SCALE = { large: 0.995, row: 0.99, featured: 0.99, small: 0.99 } as const

/**
 * The listing card of every section. The sections differ in what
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
  isQuickPick = false,
}: ListingCardProps) {
  const viewerId = useAuthStore((s) => s.user?.id)
  const isOwn = owner !== undefined || isOwnListing(item, viewerId)
  const model = getCardModel(item)
  const { images, governorate: place = '' } = item
  const endedLabel = owner ? null : endedStatusLabel(item.status)
  const owned = (size === 'large' || size === 'row') && owner ? { owner, size, ...owner.state } : null
  // Someone looking for a car must not read as one on offer.
  const isMarkedAsPick = isQuickPick && model.mark !== WANTED_MARK
  const layout = LAYOUTS[size]
  const press = usePressShrink(PRESSED_SCALE[size])
  // The ad's page shows these at once, while it reads the rest.
  const open = useCallback(() => {
    rememberCardPreview({ id: item.id, title: model.title, priceLabel: model.priceLabel, imageUrl: images[0] })
    onPress()
  }, [item.id, model.title, model.priceLabel, images, onPress])

  return (
    <CardFrame size={size} isQuickPick={isQuickPick} pressStyle={press.style}>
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
        onPress={open}
        {...press.handlers}
        style={StyleSheet.absoluteFill}
      />
      <View style={layout.photo} {...DRAWN_ONLY}>
        <CardPhoto
          uri={images[0]}
          count={item.imageCount ?? images.length}
          placeholderIcon={model.placeholderIcon}
          size={size}
          isFaded={owned?.isFaded === true}
        />
        {isQuickPick && <FeaturedGlow />}
        {endedLabel && <CardStatusOverlay label={endedLabel} />}
        {isMarkedAsPick ? <QuickPickMark /> : model.mark && <CardMark label={model.mark} size={size} />}
        {owned && <OwnerStatusMark status={owned.status} size={owned.size} />}
      </View>
      <View style={layout.body} pointerEvents="box-none">
        <View {...DRAWN_ONLY}>
          <CardFacts size={size} model={model} timeLabel={item.createdAt ? formatDate(item.createdAt) : ''} />
        </View>
        {owned?.hiddenReason && <OwnerHiddenReason reason={owned.hiddenReason} size={owned.size} />}
        <View style={layout.lastRow} pointerEvents="box-none">
          <CardLastRow
            item={item}
            model={model}
            place={place}
            size={size}
            showsSeller={seller === 'shown'}
            isOwn={isOwn}
            owner={owner}
          />
        </View>
      </View>
      {size === 'large' && !owner && <CardShareButton message={model.shareMessage} isBesideHeart={!isOwn} />}
      {!isOwn && (
        <CardFavoriteButton
          entityType={model.entityType}
          id={item.id}
          title={model.title}
          isFavorite={item.isFavorite === true}
          look={HEARTS[size]}
        />
      )}
    </CardFrame>
  )
})
