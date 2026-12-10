import React from 'react'
import { ListingCardInput } from '../../types/unified-card.types'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import {
  ListingCardBase,
  ListingCardPill,
  ListingCardBadge,
} from '../ui/ListingCardBase'
import { type GlassSupport } from '../navigation/glassSupport'
import { Colors } from '../../constants/colors'
import { premiumBadges } from '../ui/listingCardBadges'
import { EQUIPMENT_CARD_CONDITION_LABELS } from '../../constants/equipment'
import { formatCardYear, labelOrValue } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardItemDetailsField,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { getCardLocation } from '../../utils/listingLocation'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'

export interface EquipCardProps {
  item: ListingCardInput
  onPress: () => void
  fullWidth?: boolean
  gridMode?: boolean
  showChips?: boolean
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
  showChips = false,
  maxChips = 3,
  actionMenu,
  ownerActions,
  disableImageSwipe = false,
  titleNumberOfLines = 1,
  imageHeight,
  compactBody = false,
  liquidGlass,
  glassSupport,
}: EquipCardProps) => {
  const rawData = item.raw || item
  const displayImages = getCardImages(item)

  const listingTypeStr = getCardListingType(item)
  const isRental = listingTypeStr === 'RENTAL' || listingTypeStr === 'EQUIPMENT_RENT'
  const isSale = listingTypeStr === 'SALE' || listingTypeStr === 'EQUIPMENT_SALE'
  const isSellerVerified = getCardSellerVerified(item)

  const priceLabel = getVehiclePriceLabel(item, {
    isRental,
    isWanted: listingTypeStr === 'EQUIPMENT_WANTED',
  })

  // Specs
  const make = rawData.make || rawData.car?.make || rawData.details?.make
  const model = rawData.model || rawData.car?.model || rawData.details?.model
  const yearData = rawData.year || rawData.car?.year || rawData.details?.year
  const year = formatCardYear(yearData)

  const hoursUsedData =
    rawData.hoursUsed || rawData.details?.hoursUsed || getCardItemDetailsField(item, 'hoursUsed')
  const eqCondition =
    rawData.condition || rawData.details?.condition || getCardItemDetailsField(item, 'condition')
  const equipmentConditionLabel = labelOrValue(EQUIPMENT_CARD_CONDITION_LABELS, eqCondition)

  const equipName =
    item.title ||
    (make && model
      ? `${make} ${model} ${year !== 'N/A' ? year : ''}`.trim()
      : 'إعلان معدة')

  const location = getCardLocation('equipment', item)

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
  if (isRental && item.withDriver) {
    badges.push({
      key: 'driver',
      label: 'مع سائق/مشغل',
      backgroundColor: Colors.primary,
      textColor: Colors.white,
      iconName: 'person',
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

  // Pills
  const pills: ListingCardPill[] = []
  if (make) {
    pills.push({
      key: 'make',
      label: make,
      iconName: 'construct-outline',
      variant: 'neutral',
    })
  }
  if (year !== 'N/A') {
    pills.push({
      key: 'year',
      label: year,
      iconName: 'calendar-outline',
      variant: 'blue',
    })
  }
  if (hoursUsedData) {
    pills.push({
      key: 'hours',
      label: `${hoursUsedData} س`,
      iconName: 'time-outline',
      variant: 'neutral',
    })
  }
  if (equipmentConditionLabel && !isSale) {
    pills.push({
      key: 'cond',
      label: equipmentConditionLabel,
      iconName: 'information-circle-outline',
      variant: 'amber',
    })
  }

  return (
    <ListingCardBase
      item={item}
      title={equipName}
      priceLabel={priceLabel}
      isPriceNegotiable={Boolean(isSale && getCardPriceNegotiable(item))}
      location={location}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="hardware-chip-outline"
      pills={pills}
      badges={badges}
      maxChips={maxChips}
      isSellerVerified={isSellerVerified}
      status={rawData.status}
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
