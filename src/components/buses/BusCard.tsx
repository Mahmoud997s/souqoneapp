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
  compactBody?: boolean
  liquidGlass?: boolean
  glassSupport?: GlassSupport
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
  compactBody = false,
  liquidGlass,
  glassSupport,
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
    badges.push({
      key: 'rental',
      label: 'إيجار',
      backgroundColor: Colors.paleMint,
      textColor: Colors.primaryDark,
    })
  }
  if (isSale && condition === 'NEW') {
    badges.push({
      key: 'new',
      label: 'جديدة',
      backgroundColor: Colors.paleMint,
      textColor: Colors.primary,
    })
  }
  if (isSale && condition === 'USED') {
    badges.push({
      key: 'used',
      label: 'مستعملة',
      backgroundColor: Colors.surfaceAlt,
      textColor: Colors.text2,
    })
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: the extra glass pill, then seats, year, mileage, model (his order, stage 4).
  const pills: ListingCardPill[] = []
  if (listingTypeStr === 'BUS_SALE_WITH_CONTRACT') {
    pills.push({ key: 'contract', label: 'بيع مع عقد تشغيل', iconName: 'document-text-outline', glass: true })
  } else if (isRental && item.withDriver) {
    pills.push({ key: 'driver', label: 'مع سائق', iconName: 'person-outline', glass: true })
  }
  if (busCapacity) {
    pills.push({ key: 'cap', label: `${busCapacity} مقعد`, iconName: 'people-outline', variant: 'neutral' })
  }
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, iconName: 'calendar-outline', variant: 'blue' })
  }
  if (mileage) {
    pills.push({ key: 'mileage', label: mileage, iconName: 'speedometer-outline', variant: 'amber' })
  }
  if (model) {
    pills.push({ key: 'model', label: model, iconName: 'bus-outline', variant: 'neutral' })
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
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      favoriteType="BUS_LISTING"
      shareMessage={`شاهد هذه الحافلة المعروضة على سوق ون: ${busName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('BUS_LISTING', item.id)}`}
    />
  )
}

export const BusCard = React.memo(BusCardComponent, areCardPropsEqual)
