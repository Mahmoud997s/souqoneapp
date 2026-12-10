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
import { TRANSMISSION_LABELS } from '../../constants/cars'
import { EQUIPMENT_CARD_CONDITION_LABELS } from '../../constants/equipment'
import { formatCardMileage, formatCardYear, labelOrValue } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardItemDetailsField,
  getCardItemField,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'

export interface CarCardProps {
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

const CarCardComponent = ({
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
}: CarCardProps) => {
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

  // Specifications
  const make = rawData.make || rawData.car?.make || rawData.details?.make
  const model = rawData.model || rawData.car?.model || rawData.details?.model
  const yearData = rawData.year || rawData.car?.year || rawData.details?.year
  const mileageData = rawData.mileage || rawData.car?.mileage || rawData.details?.mileage

  const transRaw =
    rawData.transmission || rawData.car?.transmission || rawData.details?.transmission
  const transLabel = labelOrValue(TRANSMISSION_LABELS, transRaw)

  const year = formatCardYear(yearData)
  const mileage = formatCardMileage(mileageData)

  const isEquipment =
    listingTypeStr.startsWith('EQUIPMENT') ||
    getCardItemField(item, 'category') === 'equipment' ||
    rawData.category === 'equipment'
  const hoursUsedData =
    rawData.hoursUsed || rawData.details?.hoursUsed || getCardItemDetailsField(item, 'hoursUsed')
  const eqCondition =
    rawData.condition || rawData.details?.condition || getCardItemDetailsField(item, 'condition')
  const equipmentConditionLabel = labelOrValue(EQUIPMENT_CARD_CONDITION_LABELS, eqCondition)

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
  if (isRental && item.withDriver) {
    badges.push({
      key: 'driver',
      label: 'مع سائق',
      backgroundColor: Colors.primary,
      iconName: 'person',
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

  // Pills
  const pills: ListingCardPill[] = []
  if (isEquipment) {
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
    if (equipmentConditionLabel) {
      pills.push({
        key: 'cond',
        label: equipmentConditionLabel,
        iconName: 'information-circle-outline',
        variant: 'amber',
      })
    }
  } else {
    if (model) {
      pills.push({
        key: 'model',
        label: model,
        iconName: 'car-outline',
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
    if (transLabel) {
      pills.push({
        key: 'trans',
        label: transLabel,
        iconName: 'car-shift-pattern',
        iconFamily: 'MaterialCommunityIcons',
        variant: 'neutral',
      })
    }
    if (mileage) {
      pills.push({
        key: 'mileage',
        label: mileage,
        iconName: 'speedometer-outline',
        variant: 'amber',
      })
    }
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
      shareMessage={`شاهد هذه السيارة المعروضة على سوق ون: ${carName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('LISTING', item.id)}`}
    />
  )
}

export const CarCard = React.memo(CarCardComponent, areCardPropsEqual)
