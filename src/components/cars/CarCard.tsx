import React from 'react'
import { UnifiedCardItem } from '../../types/unified-card.types'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import {
  type ListingCardVariant,
  ListingCardBase,
  ListingCardPill,
  ListingCardBadge,
} from '../ui/ListingCardBase'
import { CARD_SPEC_PILL_LIMIT } from '../../constants/cardSystem'
import { type GlassSupport } from '../navigation/glassSupport'
import { cardImagePill, premiumBadges } from '../ui/listingCardBadges'
import { TRANSMISSION_LABELS } from '../../constants/cars'
import { formatCardMileage, formatCardYear, labelOrValue } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'

export interface CarCardProps {
  item: UnifiedCardItem
  onPress: () => void
  fullWidth?: boolean
  gridMode?: boolean
  maxChips?: number
  actionMenu?: React.ReactNode
  ownerActions?: React.ReactNode
  disableImageSwipe?: boolean
  titleNumberOfLines?: number
  imageHeight?: number
  /** Search results: no seller photo or name on the card (the time stays). */
  hideSeller?: boolean
  compactBody?: boolean
  liquidGlass?: boolean
  glassSupport?: GlassSupport
  /** The home's compact cards (ListingCardCompact). */
  variant?: ListingCardVariant
  /** Micro card: a place line under the title. */
  showLocation?: boolean
}

const CarCardComponent = ({
  item,
  onPress,
  fullWidth = false,
  gridMode = false,
  maxChips = CARD_SPEC_PILL_LIMIT,
  actionMenu,
  ownerActions,
  disableImageSwipe = false,
  titleNumberOfLines = 1,
  imageHeight,
  hideSeller = false,
  compactBody = false,
  liquidGlass,
  glassSupport,
  variant,
  showLocation,
}: CarCardProps) => {
  const displayImages = getCardImages(item)

  const listingTypeStr = getCardListingType(item)
  const isRental = listingTypeStr === 'RENTAL'
  const isSale = listingTypeStr === 'SALE'
  const isSellerVerified = getCardSellerVerified(item)

  const priceLabel = getVehiclePriceLabel(item, { isRental })

  // Specifications
  const { make, model } = item
  const transLabel = labelOrValue(TRANSMISSION_LABELS, item.transmission)

  const year = formatCardYear(item.year)
  const mileage = formatCardMileage(item.mileage)

  const carName =
    item.title ||
    (make && model
      ? `${make} ${model} ${year !== 'N/A' ? year : ''}`.trim()
      : 'إعلان بدون عنوان')

  // Badges
  const badges: ListingCardBadge[] = []
  if (isRental) {
    badges.push(cardImagePill('rental', 'إيجار', 'teal'))
  }
  if (isSale && item.condition === 'NEW') {
    badges.push(cardImagePill('new', 'جديد', 'soft'))
  }
  if (isSale && item.condition === 'LIKE_NEW') {
    badges.push(cardImagePill('like_new', 'شبه جديد', 'soft'))
  }
  if (isSale && item.condition === 'USED') {
    badges.push(cardImagePill('used', 'مستعمل', 'soft'))
  }
  if (isRental && item.withDriver) {
    badges.push(cardImagePill('driver', 'مع سائق', 'soft'))
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: year, mileage, gearbox, model (his order); the card shows the first 3 that exist.
  const pills: ListingCardPill[] = []
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, variant: 'blue' })
  }
  if (mileage) {
    pills.push({ key: 'mileage', label: mileage, variant: 'amber' })
  }
  if (transLabel) {
    pills.push({ key: 'trans', label: transLabel, variant: 'neutral' })
  }
  if (model) {
    pills.push({ key: 'model', label: model, variant: 'neutral' })
  }

  return (
    <ListingCardBase
      item={item}
      title={carName}
      priceLabel={priceLabel}
      isPriceNegotiable={Boolean(isSale && getCardPriceNegotiable(item))}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="car-sport"
      pills={pills}
      badges={badges}
      maxChips={maxChips}
      isSellerVerified={isSellerVerified}
      status={item.status}
      fullWidth={fullWidth}
      gridMode={gridMode}
      actionMenu={actionMenu}
      ownerActions={ownerActions}
      disableImageSwipe={disableImageSwipe}
      titleNumberOfLines={titleNumberOfLines}
      imageHeight={imageHeight}
      hideSeller={hideSeller}
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      variant={variant}
      showLocation={showLocation}
      shareMessage={`شاهد هذه السيارة المعروضة على سوق ون: ${carName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('LISTING', item.id)}`}
    />
  )
}

export const CarCard = React.memo(CarCardComponent, areCardPropsEqual)
