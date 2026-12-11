import React from 'react'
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
import { PART_CATEGORY_LABELS, VEHICLE_TYPE_LABELS } from '../../constants/parts'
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
  maxChips = CARD_SPEC_PILL_LIMIT,
  actionMenu,
  ownerActions,
  disableImageSwipe = false,
  titleNumberOfLines = 1,
  imageHeight,
  compactBody = false,
  liquidGlass,
  glassSupport,
}) => {
  const displayImages = getCardImages(item)

  // Seller verification
  const isSellerVerified = getCardSellerVerified(item)

  const partTitle = item.title || 'قطعة غيار'

  const priceLabel = getPartPriceLabel(item)

  const isPriceNegotiable = Boolean(item.isPriceNegotiable)

  const { partCategory, isOriginal, partNumber } = item
  const categoryLabel = (partCategory && PART_CATEGORY_LABELS[partCategory]) || partCategory || ''

  const conditionCode = String(item.condition || '').toUpperCase()

  // Badges: the condition on the image (matching Cars/Buses/Equipment).
  const badges: ListingCardBadge[] = []
  if (conditionCode === 'NEW') {
    badges.push({ key: 'new', label: 'جديد', backgroundColor: Colors.paleMint, textColor: Colors.primary })
  } else if (conditionCode === 'LIKE_NEW') {
    badges.push({ key: 'like_new', label: 'شبه جديد', backgroundColor: Colors.forestGreen, textColor: Colors.white })
  } else if (conditionCode === 'USED') {
    badges.push({ key: 'used', label: 'مستعمل', backgroundColor: Colors.surfaceAlt, textColor: Colors.text2 })
  } else if (conditionCode === 'REFURBISHED') {
    badges.push({ key: 'refurbished', label: 'مجدد', backgroundColor: Colors.forestGreen, textColor: Colors.white })
  }

  badges.push(...premiumBadges(item.isPremium))

  // Pills: original or commercial, category, part number, vehicle type (his order, stage 4).
  const pills: ListingCardPill[] = []
  if (typeof isOriginal === 'boolean') {
    pills.push({
      key: isOriginal ? 'orig' : 'commercial',
      label: isOriginal ? 'أصلي وكالة' : 'تجاري / بديل',
      iconName: 'shield-checkmark-outline',
      variant: 'neutral',
    })
  }
  if (categoryLabel) {
    pills.push({ key: 'cat', label: categoryLabel, iconName: 'grid-outline', variant: 'neutral' })
  }
  if (partNumber) {
    pills.push({ key: 'partNo', label: partNumber, iconName: 'barcode-outline', variant: 'blue' })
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
