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
  hideSeller = false,
  compactBody = false,
  liquidGlass,
  glassSupport,
  variant,
  showLocation,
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
    badges.push(cardImagePill('rental', 'إيجار', 'teal'))
  }
  if (isSale && eqCondition === 'NEW') {
    badges.push(cardImagePill('new', 'جديدة', 'soft'))
  }
  if (isSale && eqCondition === 'LIKE_NEW') {
    badges.push(cardImagePill('like_new', 'شبه جديدة', 'soft'))
  }
  if (isSale && eqCondition === 'USED') {
    badges.push(cardImagePill('used', 'مستعملة', 'soft'))
  }
  if (isSale && eqCondition === 'REFURBISHED') {
    badges.push(cardImagePill('refurbished', 'مجددة', 'soft'))
  }
  if (isRental && item.withDriver) {
    badges.push(cardImagePill('driver', 'مع سائق/مشغل', 'soft'))
  }
  badges.push(...premiumBadges(item.isPremium))

  // Pills: equipment type, make, model, year (his order); the card shows the first 3 that exist.
  const pills: ListingCardPill[] = []
  if (item.equipmentType) {
    pills.push({ key: 'type', label: getEquipmentTypeLabel(item.equipmentType), variant: 'neutral' })
  }
  if (make) {
    pills.push({ key: 'make', label: make, variant: 'neutral' })
  }
  if (model) {
    pills.push({ key: 'model', label: model, variant: 'neutral' })
  }
  if (year !== 'N/A') {
    pills.push({ key: 'year', label: year, variant: 'blue' })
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
      hideSeller={hideSeller}
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      variant={variant}
      showLocation={showLocation}
      favoriteType="EQUIPMENT_LISTING"
      shareMessage={`شاهد هذه المعدة المعروضة على سوق ون: ${equipName}\nالسعر: ${priceLabel}\n${buildListingShareUrl('EQUIPMENT_LISTING', item.id)}`}
    />
  )
}

export const EquipCard = React.memo(EquipCardComponent, areCardPropsEqual)
