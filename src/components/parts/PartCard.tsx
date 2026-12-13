import React from 'react'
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
import { PART_CATEGORY_LABELS, VEHICLE_TYPE_LABELS } from '../../constants/parts'
import { CARD_PART_CATEGORY_SHORT } from '../../constants/cardShortLabels'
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
  hideSeller = false,
  compactBody = false,
  liquidGlass,
  glassSupport,
  variant,
  showLocation,
}) => {
  const displayImages = getCardImages(item)

  // Seller verification
  const isSellerVerified = getCardSellerVerified(item)

  const partTitle = item.title || 'قطعة غيار'

  const priceLabel = getPartPriceLabel(item)

  const isPriceNegotiable = Boolean(item.isPriceNegotiable)

  const { partCategory, isOriginal, partNumber } = item
  const categoryLabel =
    (partCategory && (CARD_PART_CATEGORY_SHORT[partCategory] || PART_CATEGORY_LABELS[partCategory])) ||
    partCategory ||
    ''

  const conditionCode = String(item.condition || '').toUpperCase()

  // Badges: the condition on the image (matching Cars/Buses/Equipment).
  const badges: ListingCardBadge[] = []
  if (conditionCode === 'NEW') {
    badges.push(cardImagePill('new', 'جديد', 'soft'))
  } else if (conditionCode === 'LIKE_NEW') {
    badges.push(cardImagePill('like_new', 'شبه جديد', 'soft'))
  } else if (conditionCode === 'USED') {
    badges.push(cardImagePill('used', 'مستعمل', 'soft'))
  } else if (conditionCode === 'REFURBISHED') {
    badges.push(cardImagePill('refurbished', 'مجدد', 'soft'))
  }

  badges.push(...premiumBadges(item.isPremium))

  // Pills: original or commercial, category, part number, vehicle type (his order); the card
  // shows the first 3 that exist, in short words.
  const pills: ListingCardPill[] = []
  if (typeof isOriginal === 'boolean') {
    pills.push({ key: isOriginal ? 'orig' : 'commercial', label: isOriginal ? 'أصلي' : 'تجاري', variant: 'neutral' })
  }
  if (categoryLabel) {
    pills.push({ key: 'cat', label: categoryLabel, variant: 'neutral' })
  }
  if (partNumber) {
    pills.push({ key: 'partNo', label: partNumber, variant: 'blue' })
  }
  const vehicleTypes = item.compatibleVehicleTypes
  if (Array.isArray(vehicleTypes) && vehicleTypes.length > 0) {
    const typeLabels = vehicleTypes.map((t) => VEHICLE_TYPE_LABELS[t] ?? t)
    pills.push({ key: 'vehTypes', label: typeLabels.join('، '), variant: 'neutral' })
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
      hideSeller={hideSeller}
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      variant={variant}
      showLocation={showLocation}
      favoriteType="SPARE_PART"
      shareMessage={`شاهد هذه القطعة المعروضة على سوق ون: ${partTitle}\nالسعر: ${priceLabel}\n${buildListingShareUrl('SPARE_PART', String(item.id))}`}
    />
  )
}

export const PartCard = React.memo(PartCardComponent, areCardPropsEqual)
