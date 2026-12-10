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
import { formatCardMileage, formatCardYear, labelOrValue } from '../../utils/cardSpecs'
import {
  getCardImages,
  getCardItemDetailsField,
  getCardListingType,
  getCardPriceNegotiable,
  getCardSellerVerified,
  getVehiclePriceLabel,
} from '../../utils/cardItemHelpers'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'

const BUS_TYPE_NAMES: Record<string, string> = {
  MINI_BUS: 'ميني باص',
  MEDIUM_BUS: 'حافلة متوسطة',
  LARGE_BUS: 'حافلة كبيرة',
  COASTER: 'كوستر',
  SCHOOL_BUS: 'حافلة مدرسية',
}

export interface BusCardProps {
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

const BusCardComponent = ({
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
}: BusCardProps) => {
  const rawData = item.raw || item
  const displayImages = getCardImages(item)

  const listingTypeStr = getCardListingType(item)
  const isRental = listingTypeStr === 'BUS_RENT' || listingTypeStr === 'RENTAL'
  const isSale = listingTypeStr === 'BUS_SALE' || listingTypeStr === 'SALE'

  const isSellerVerified = getCardSellerVerified(item)

  const priceLabel = getVehiclePriceLabel(item, { isRental })

  // Specifications
  const make = rawData.make || rawData.bus?.make || rawData.details?.make
  const yearData = rawData.year || rawData.bus?.year || rawData.details?.year
  const mileageData = rawData.mileage || rawData.bus?.mileage || rawData.details?.mileage
  const busCapacity =
    rawData.capacity ||
    rawData.bus?.capacity ||
    rawData.details?.capacity ||
    getCardItemDetailsField(item, 'capacity')
  const busTypeRaw =
    rawData.busType ||
    rawData.bus?.busType ||
    rawData.details?.busType ||
    getCardItemDetailsField(item, 'busType')
  const condition =
    rawData.condition ||
    rawData.bus?.condition ||
    rawData.details?.condition ||
    getCardItemDetailsField(item, 'condition')

  const transRaw =
    rawData.transmission || rawData.bus?.transmission || rawData.details?.transmission
  const transLabel = labelOrValue(TRANSMISSION_LABELS, transRaw)

  const year = formatCardYear(yearData)
  const mileage = formatCardMileage(mileageData)
  const busTypeLabel = busTypeRaw ? BUS_TYPE_NAMES[busTypeRaw] || busTypeRaw : ''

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
  if (listingTypeStr === 'BUS_SALE_WITH_CONTRACT') {
    badges.push({
      key: 'contract',
      label: 'بيع مع عقد تشغيل',
      backgroundColor: Colors.primaryDark,
      textColor: Colors.white,
      borderColor: Colors.whiteAlpha30,
      iconName: 'document-text',
    })
  }
  if (isRental && item.withDriver) {
    badges.push({
      key: 'driver',
      label: 'مع سائق',
      backgroundColor: Colors.primary,
      textColor: Colors.white,
      iconName: 'person',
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

  // Pills
  const pills: ListingCardPill[] = []
  if (busTypeLabel) {
    pills.push({
      key: 'type',
      label: busTypeLabel,
      iconName: 'bus-outline',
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
  if (busCapacity) {
    pills.push({
      key: 'cap',
      label: `${busCapacity} مقعد`,
      iconName: 'people-outline',
      variant: 'neutral',
    })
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
      favoriteType="BUS_LISTING"
      shareMessage={`شاهد هذه الحافلة المعروضة على سوق ون: ${busName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('BUS_LISTING', item.id)}`}
    />
  )
}

export const BusCard = React.memo(BusCardComponent, areCardPropsEqual)
