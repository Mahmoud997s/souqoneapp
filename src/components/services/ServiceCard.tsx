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
import { Colors } from '../../constants/colors'
import { SERVICE_TYPE_LABELS } from '../../constants/services'
import { CARD_PROVIDER_TYPE_SHORT, CARD_SERVICE_TYPE_SHORT } from '../../constants/cardShortLabels'
import { getCardImages, getCardSellerVerified, getServicePriceLabel } from '../../utils/cardItemHelpers'
import { UnifiedCardItem } from '../../types/unified-card.types'
import { areCardPropsEqual } from '../../utils/cardMemoComparison'
import { getServiceOpenState } from '../../utils/serviceOpenNow'
import { cardImagePill } from '../ui/listingCardBadges'

const PROVIDER_TYPE_LABELS: Record<string, string> = {
  WORKSHOP: 'ورشة',
  INDIVIDUAL: 'فرد',
  MOBILE: 'خدمة متنقلة',
  COMPANY: 'شركة',
}

export interface ServiceCardProps {
  item: UnifiedCardItem
  onPress: () => void
  fullWidth?: boolean
  gridMode?: boolean
  maxChips?: number
  disableImageSwipe?: boolean
  titleNumberOfLines?: number
  imageHeight?: number
  /** Search results: no seller photo or name on the card (the time stays). */
  hideSeller?: boolean
  compactBody?: boolean
  actionMenu?: React.ReactNode
  ownerActions?: React.ReactNode
  liquidGlass?: boolean
  glassSupport?: GlassSupport
  /** The home's compact cards (ListingCardCompact). */
  variant?: ListingCardVariant
  /** Micro card: a place line under the title. */
  showLocation?: boolean
}

const ServiceCardComponent = ({
  item,
  onPress,
  fullWidth = false,
  gridMode = false,
  maxChips = CARD_SPEC_PILL_LIMIT,
  disableImageSwipe = false,
  titleNumberOfLines = 1,
  imageHeight,
  hideSeller = false,
  compactBody = false,
  actionMenu,
  ownerActions,
  liquidGlass,
  glassSupport,
  variant,
  showLocation,
}: ServiceCardProps) => {
  const displayImages = getCardImages(item)
  const providerName = item.providerName || ''
  const providerType = item.providerType || ''
  const isHomeService = item.isHomeService === true
  const serviceType = item.serviceType || ''
  const isSellerVerified = getCardSellerVerified(item)

  // Short names on the card (his pick); the full names stay on the listing page.
  const serviceTypeLabel =
    CARD_SERVICE_TYPE_SHORT[serviceType] || SERVICE_TYPE_LABELS[serviceType] || serviceType
  const providerTypeLabel =
    CARD_PROVIDER_TYPE_SHORT[providerType] || PROVIDER_TYPE_LABELS[providerType] || providerType
  // Open or closed now, in Oman time; undefined (no pill) when the schedule cannot tell.
  const openState = getServiceOpenState(item)

  const priceLabel = getServicePriceLabel(item)

  // Badges
  const badges: ListingCardBadge[] = []
  if (isHomeService) {
    badges.push(cardImagePill('home', 'خدمة متنقلة', 'teal'))
  }

  // Pills: open or closed now, service type, provider type (his order), in short words.
  const pills: ListingCardPill[] = []
  if (openState) {
    pills.push({
      key: openState === 'open' ? 'openNow' : 'closedNow',
      label: openState === 'open' ? 'متاح الآن' : 'مغلق الآن',
      variant: 'neutral',
      textColor: openState === 'open' ? Colors.primary : undefined,
    })
  }
  if (serviceTypeLabel) {
    pills.push({ key: 'type', label: serviceTypeLabel, variant: 'neutral' })
  }
  if (providerTypeLabel) {
    pills.push({ key: 'providerType', label: providerTypeLabel, variant: 'blue' })
  }

  return (
    <ListingCardBase
      item={item}
      title={item.title}
      priceLabel={priceLabel}
      onPress={onPress}
      displayImages={displayImages}
      placeholderIcon="build"
      pills={pills}
      badges={badges}
      maxChips={maxChips}
      isSellerVerified={isSellerVerified}
      fullWidth={fullWidth}
      gridMode={gridMode}
      disableImageSwipe={disableImageSwipe}
      titleNumberOfLines={titleNumberOfLines}
      imageHeight={imageHeight}
      hideSeller={hideSeller}
      compactBody={compactBody}
      liquidGlass={liquidGlass ?? true}
      glassSupport={glassSupport}
      variant={variant}
      showLocation={showLocation}
      favoriteType="CAR_SERVICE"
      shareMessage={`شاهد هذه الخدمة على سوق ون: ${item.title}\nالمزود: ${providerName}\n${buildListingShareUrl('CAR_SERVICE', item.id)}`}
      actionMenu={actionMenu}
      ownerActions={ownerActions}
    />
  )
}

export const ServiceCard = React.memo(ServiceCardComponent, areCardPropsEqual)
