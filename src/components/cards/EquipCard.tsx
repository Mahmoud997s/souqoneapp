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
import { formatCardYear } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'
import { getEquipmentTypeLabel } from '../../utils/equipment-mappers'

export interface EquipCardProps {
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

const EquipCardComponent = ({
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
}: EquipCardProps) => {
  const displayImages = getCardImages(item)

  const listingTypeStr = getCardListingType(item)
  const isRental = listingTypeStr === 'RENTAL' || listingTypeStr === 'EQUIPMENT_RENT'
  const isSale = listingTypeStr === 'SALE' || listingTypeStr === 'EQUIPMENT_SALE'
  const isSellerVerified = getCardSellerVerified(item)

  const priceLabel = getVehiclePriceLabel(item, { isRental })

  // Specs
  const { make, model, condition: eqCondition } = item
  const year = formatCardYear(item.year)


  const equipName =
    item.title ||
    (make && model
      ? `${make} ${model} ${year !== 'N/A' ? year : ''}`.trim()
      : 'إعلان معدة')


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
  if (isSale && eqCondition === 'NEW') {
    badges.push({
      key: 'new',
      label: 'جديدة',
      backgroundColor: Colors.paleMint,
      textColor: Colors.primary,
    })
  }
  if (isSale && eqCondition === 'LIKE_NEW') {
    badges.push({
      key: 'like_new',
      label: 'شبه جديدة',
      backgroundColor: Colors.forestGreen,
      textColor: Colors.white,
    })
  }
  if (isSale && eqCondition === 'USED') {
    badges.push({
      key: 'used',
      label: 'مستعملة',
      backgroundColor: Colors.surfaceAlt,
      textColor: Colors.text2,
    })
  }
  if (isSale && eqCondition === 'REFURBISHED') {
    badges.push({
      key: 'refurbished',
      label: 'مجددة',
      backgroundColor: Colors.forestGreen,
      textColor: Colors.white,
    })
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: the extra glass pill, then equipment type, make, model, year (his order, stage 4).
  const pills: ListingCardPill[] = []
  if (isRental && item.withDriver) {
    pills.push({ key: 'driver', label: 'مع سائق/مشغل', iconName: 'person-outline', glass: true })
  }
  if (item.equipmentType) {
    pills.push({
      key: 'type',
      label: getEquipmentTypeLabel(item.equipmentType),
      iconName: 'construct-outline',
      variant: 'neutral',
    })
  }
  if (make) {
    pills.push({ key: 'make', label: make, iconName: 'pricetag-outline', variant: 'neutral' })
  }
  if (model) {
    pills.push({ key: 'model', label: model, iconName: 'cube-outline', variant: 'neutral' })
  }
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, iconName: 'calendar-outline', variant: 'blue' })
  }

  return (
    <ListingCardBase
      item={item}
      title={equipName}
      priceLabel={priceLabel}
      isPriceNegotiable={Boolean(isSale && getCardPriceNegotiable(item))}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="hardware-chip-outline"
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
      favoriteType="EQUIPMENT_LISTING"
      shareMessage={`شاهد هذه المعدة المعروضة على سوق ون: ${equipName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('EQUIPMENT_LISTING', item.id)}`}
    />
  )
}

export const EquipCard = React.memo(EquipCardComponent, areCardPropsEqual)
