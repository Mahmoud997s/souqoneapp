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
import { formatCardMileage, formatCardYear } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'

export interface BusCardProps {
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

const BusCardComponent = ({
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
}: BusCardProps) => {
  const displayImages = getCardImages(item)

  const listingTypeStr = getCardListingType(item)
  const isRental = listingTypeStr === 'BUS_RENT' || listingTypeStr === 'RENTAL'
  const isSale = listingTypeStr === 'BUS_SALE' || listingTypeStr === 'SALE'

  const isSellerVerified = getCardSellerVerified(item)

  const priceLabel = getVehiclePriceLabel(item, { isRental })

  // Specifications
  const { make, model, capacity: busCapacity, condition } = item

  const year = formatCardYear(item.year)
  const mileage = formatCardMileage(item.mileage)

  const busName =
    item.title ||
    (make
      ? `${make} ${busCapacity ? busCapacity + ' مقعد' : ''} ${year !== 'N/A' ? year : ''}`.trim()
      : 'إعلان حافلة')

  // Badges
  const badges: ListingCardBadge[] = []
  if (isRental) {
    badges.push(cardImagePill('rental', 'إيجار', 'teal'))
  }
  if (isSale && condition === 'NEW') {
    badges.push(cardImagePill('new', 'جديدة', 'soft'))
  }
  if (isSale && condition === 'USED') {
    badges.push(cardImagePill('used', 'مستعملة', 'soft'))
  }
  if (listingTypeStr === 'BUS_SALE_WITH_CONTRACT') {
    badges.push(cardImagePill('contract', 'بيع مع عقد تشغيل', 'soft'))
  } else if (isRental && item.withDriver) {
    badges.push(cardImagePill('driver', 'مع سائق', 'soft'))
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: seats, year, mileage, model (his order); the card shows the first 3 that exist.
  const pills: ListingCardPill[] = []
  if (busCapacity) {
    pills.push({ key: 'cap', label: `${busCapacity} مقعد`, variant: 'neutral' })
  }
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, variant: 'blue' })
  }
  if (mileage) {
    pills.push({ key: 'mileage', label: mileage, variant: 'amber' })
  }
  if (model) {
    pills.push({ key: 'model', label: model, variant: 'neutral' })
  }

  return (
    <ListingCardBase
      item={item}
      title={busName}
      priceLabel={priceLabel}
      isPriceNegotiable={Boolean(isSale && getCardPriceNegotiable(item))}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="bus-outline"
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
      favoriteType="BUS_LISTING"
      shareMessage={`شاهد هذه الحافلة المعروضة على سوق ون: ${busName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('BUS_LISTING', item.id)}`}
    />
  )
}

export const BusCard = React.memo(BusCardComponent, areCardPropsEqual)
