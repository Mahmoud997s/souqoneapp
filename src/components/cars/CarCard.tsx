import React from 'react'
import { UnifiedCardItem } from '../../types/unified-card.types'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import {
  ListingCardBase,
  ListingCardPill,
  ListingCardBadge,
} from '../ui/ListingCardBase'
import { CARD_SPEC_PILL_LIMIT } from '../../constants/cardSystem'
import { type GlassSupport } from '../navigation/glassSupport'
import { Colors } from '../../constants/colors'
import { premiumBadges } from '../ui/listingCardBadges'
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
  compactBody?: boolean
  liquidGlass?: boolean
  glassSupport?: GlassSupport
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
  compactBody = false,
  liquidGlass,
  glassSupport,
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
    badges.push({
      key: 'rental',
      label: 'إيجار',
      backgroundColor: Colors.warningYellow,
      textColor: Colors.shadowBlack,
    })
  }
  if (isSale && item.condition === 'NEW') {
    badges.push({
      key: 'new',
      label: 'جديد',
      backgroundColor: Colors.paleMint,
      textColor: Colors.primary,
    })
  }
  if (isSale && item.condition === 'LIKE_NEW') {
    badges.push({
      key: 'like_new',
      label: 'شبه جديد',
      backgroundColor: Colors.forestGreen,
      textColor: Colors.white,
    })
  }
  if (isSale && item.condition === 'USED') {
    badges.push({
      key: 'used',
      label: 'مستعمل',
      backgroundColor: Colors.surfaceAlt,
      textColor: Colors.text2,
    })
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: the extra glass pill, then year, mileage, gearbox, model (his order, stage 4).
  const pills: ListingCardPill[] = []
  if (isRental && item.withDriver) {
    pills.push({ key: 'driver', label: 'مع سائق', iconName: 'person-outline', glass: true })
  }
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, iconName: 'calendar-outline', variant: 'blue' })
  }
  if (mileage) {
    pills.push({ key: 'mileage', label: mileage, iconName: 'speedometer-outline', variant: 'amber' })
  }
  if (transLabel) {
    pills.push({
      key: 'trans',
      label: transLabel,
      iconName: 'car-shift-pattern',
      iconFamily: 'MaterialCommunityIcons',
      variant: 'neutral',
    })
  }
  if (model) {
    pills.push({ key: 'model', label: model, iconName: 'car-outline', variant: 'neutral' })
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
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      shareMessage={`شاهد هذه السيارة المعروضة على سوق ون: ${carName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('LISTING', item.id)}`}
    />
  )
}

export const CarCard = React.memo(CarCardComponent, areCardPropsEqual)
