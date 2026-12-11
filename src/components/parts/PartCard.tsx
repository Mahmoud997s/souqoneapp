import React from 'react'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import {
  ListingCardBase,
  ListingCardPill,
  ListingCardBadge,
} from '../ui/ListingCardBase'
import { type GlassSupport } from '../navigation/glassSupport'
import { Colors } from '../../constants/colors'
import { premiumBadges } from '../ui/listingCardBadges'
import { PART_CATEGORY_LABELS, PART_CONDITION_LABELS } from '../../constants/parts'
import {
  WARRANTY_DURATION_LABELS,
  VEHICLE_TYPE_LABELS,
} from '../../constants/parts'
import { useMakesCatalog } from '../../hooks/useMakesCatalog'
import { resolveMakes } from '../../utils/partMakes'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'
import { type UnifiedCardItem } from '../../types/unified-card.types'
import {
  getCardImages,
  getCardSellerVerified,
  getPartPriceLabel,
} from '../../utils/cardItemHelpers'

export interface PartCardProps {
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

const PartCardComponent: React.FC<PartCardProps> = ({
  item,
  onPress,
  fullWidth = false,
  gridMode = false,
  maxChips = 3,
  actionMenu,
  ownerActions,
  disableImageSwipe = false,
  titleNumberOfLines = 1,
  imageHeight,
  compactBody = false,
  liquidGlass,
  glassSupport,
}) => {
  const makesCatalog = useMakesCatalog()

  const displayImages = getCardImages(item)

  // Seller verification
  const isSellerVerified = getCardSellerVerified(item)

  const partTitle = item.title || 'قطعة غيار'

  const priceLabel = getPartPriceLabel(item)

  const isPriceNegotiable = Boolean(item.isPriceNegotiable)

  const { partCategory, isOriginal, partNumber, yearFrom, yearTo } = item
  const categoryLabel = (partCategory && PART_CATEGORY_LABELS[partCategory]) || partCategory || ''

  const conditionCode = String(item.condition || '').toUpperCase()
  const conditionLabel = PART_CONDITION_LABELS[conditionCode] || conditionCode

  const makeLabels = resolveMakes(item.compatibleMakes ?? [], makesCatalog).labels
  const compatibleModels = item.compatibleModelsText || ''
  let yearRange = ''
  if (yearFrom && yearTo) {
    yearRange = `${yearFrom} - ${yearTo}`
  } else if (yearFrom) {
    yearRange = `من ${yearFrom}`
  } else if (yearTo) {
    yearRange = `حتى ${yearTo}`
  }


  // Badges: ONE consistent primary overlay badge (matching Cars/Buses/Equipment)
  const badges: ListingCardBadge[] = []
  let hasConditionOverlayBadge = false
  if (conditionCode === 'NEW') {
    badges.push({ key: 'new', label: 'جديد', backgroundColor: Colors.paleMint, textColor: Colors.primary })
    hasConditionOverlayBadge = true
  } else if (conditionCode === 'LIKE_NEW') {
    badges.push({ key: 'like_new', label: 'شبه جديد', backgroundColor: Colors.forestGreen, textColor: Colors.white })
    hasConditionOverlayBadge = true
  } else if (conditionCode === 'USED') {
    badges.push({ key: 'used', label: 'مستعمل', backgroundColor: Colors.surfaceAlt, textColor: Colors.text2 })
    hasConditionOverlayBadge = true
  } else if (conditionCode === 'REFURBISHED') {
    badges.push({ key: 'refurbished', label: 'مجدد', backgroundColor: Colors.forestGreen, textColor: Colors.white })
    hasConditionOverlayBadge = true
  }

  let hasOriginalityOverlayBadge = false
  if (!hasConditionOverlayBadge) {
    if (isOriginal === true) {
      badges.push({
        key: 'orig',
        label: 'أصلي وكالة',
        backgroundColor: Colors.primaryDark,
        textColor: Colors.white,
        iconName: 'shield-checkmark',
      })
      hasOriginalityOverlayBadge = true
    } else if (isOriginal === false) {
      badges.push({
        key: 'commercial',
        label: 'تجاري / بديل',
        backgroundColor: Colors.surfaceAlt,
        textColor: Colors.text2,
      })
      hasOriginalityOverlayBadge = true
    }
  }

  badges.push(...premiumBadges(item.isPremium))

  // Pills
  const pills: ListingCardPill[] = []
  if (categoryLabel) {
    pills.push({
      key: 'cat',
      label: categoryLabel,
      iconName: 'grid-outline',
      variant: 'neutral',
    })
  }
  if (partNumber) {
    pills.push({
      key: 'partNo',
      label: partNumber,
      iconName: 'barcode-outline',
      variant: 'blue',
    })
  }
  if (makeLabels.length > 0) {
    pills.push({
      key: 'makes',
      label: makeLabels.slice(0, 2).join('، '),
      iconName: 'car-outline',
      variant: 'neutral',
    })
  }
  if (compatibleModels) {
    pills.push({
      key: 'models',
      label: compatibleModels,
      iconName: 'car-sport-outline',
      variant: 'neutral',
    })
  }
  if (yearRange) {
    pills.push({
      key: 'year',
      label: yearRange,
      iconName: 'calendar-outline',
      variant: 'blue',
    })
  }
  if (!hasOriginalityOverlayBadge && typeof isOriginal === 'boolean') {
    pills.push({
      key: isOriginal ? 'orig' : 'commercial',
      label: isOriginal ? 'أصلي وكالة' : 'تجاري / بديل',
      iconName: 'shield-checkmark-outline',
      variant: 'neutral',
    })
  }
  if (!hasConditionOverlayBadge && conditionLabel) {
    pills.push({
      key: 'cond',
      label: conditionLabel,
      iconName: 'information-circle-outline',
      variant: 'amber',
    })
  }
  if (item.hasWarranty) {
    const duration = item.warrantyDuration
    pills.push({
      key: 'warranty',
      label: duration ? (WARRANTY_DURATION_LABELS[duration] ?? 'ضمان') : 'يوجد ضمان',
      iconName: 'shield-checkmark-outline',
      variant: 'green',
    })
  }
  const vehicleTypes = item.compatibleVehicleTypes
  if (Array.isArray(vehicleTypes) && vehicleTypes.length > 0) {
    const typeLabels = vehicleTypes.map((t) => VEHICLE_TYPE_LABELS[t] ?? t)
    pills.push({
      key: 'vehTypes',
      label: typeLabels.join('، '),
      iconName: 'construct-outline',
      variant: 'neutral',
    })
  }

  return (
    <ListingCardBase
      item={item}
      title={partTitle}
      priceLabel={priceLabel}
      isPriceNegotiable={isPriceNegotiable}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="construct-outline"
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
      favoriteType="SPARE_PART"
      shareMessage={`شاهد هذه القطعة المعروضة على سوق ون: ${partTitle}\nالسعر: ${priceLabel}\n${buildListingShareUrl('SPARE_PART', String(item.id))}`}
    />
  )
}

export const PartCard = React.memo(PartCardComponent, areCardPropsEqual)
