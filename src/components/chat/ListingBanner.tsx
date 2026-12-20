import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { BUS_CONTRACT_LABEL, DEAL_TYPE_LABELS } from '../../constants/options/dealType'
import { Colors } from '../../constants/colors'
import { getSectionConditionLabel } from '../../constants/conditions'
import { formatListingPrice } from '../../utils/listingPrice'
import { getServicePriceLabel } from '../../utils/cardItemHelpers'
import { GALLERY_CATEGORY_ICONS } from '../listing-detail/ImageGallery'
import { conditionSectionForEntityType } from '../../utils/contactEntityType'

type IoniconName = keyof typeof Ionicons.glyphMap

const EXTRA_ENTITY_ICONS: Record<string, IoniconName> = {
  DRIVER_JOB: 'briefcase-outline',
  JOB: 'briefcase-outline',
  DRIVER_PROFILE: GALLERY_CATEGORY_ICONS.operators,
  EMPLOYER_PROFILE: GALLERY_CATEGORY_ICONS.operators,
  CARRIER_PROFILE: GALLERY_CATEGORY_ICONS.operators,
  USER: GALLERY_CATEGORY_ICONS.operators,
  TRANSPORT_REQUEST: 'document-text-outline',
  PART_REQUEST: 'document-text-outline',
  PARTS_REQUEST: 'document-text-outline',
  SERVICE_REQUEST: 'document-text-outline',
}

const NEUTRAL_FALLBACK_ICON: IoniconName = 'pricetag-outline'

export function listingBannerFallbackIcon(entityType?: string | null): IoniconName {
  const upper = (entityType ?? '').trim().toUpperCase()
  if (!upper) return NEUTRAL_FALLBACK_ICON

  switch (upper) {
    case 'LISTING':
    case 'CAR':
    case 'CARS':
      return GALLERY_CATEGORY_ICONS.cars
    case 'BUS_LISTING':
    case 'BUS':
    case 'BUSES':
      return GALLERY_CATEGORY_ICONS.buses
    case 'EQUIPMENT_LISTING':
    case 'EQUIPMENT':
      return GALLERY_CATEGORY_ICONS.equipment
    case 'OPERATOR_LISTING':
    case 'OPERATOR':
    case 'OPERATORS':
      return GALLERY_CATEGORY_ICONS.operators
    case 'SPARE_PART':
    case 'SPARE_PARTS':
    case 'PART':
    case 'PARTS':
      return GALLERY_CATEGORY_ICONS.parts
    case 'CAR_SERVICE':
    case 'CAR_SERVICES':
    case 'SERVICE':
    case 'SERVICES':
      return GALLERY_CATEGORY_ICONS.services
    default:
      return EXTRA_ENTITY_ICONS[upper] ?? NEUTRAL_FALLBACK_ICON
  }
}

export interface ListingBannerProps {
  listing: {
    id: string
    title: string
    entityType?: string | null
    price?: number
    /** Services: the highest price; the banner then follows the service card's price line. */
    priceTo?: number
    dailyPrice?: number
    monthlyPrice?: number
    budgetMin?: number
    budgetMax?: number
    dailyRate?: number
    hourlyRate?: number
    hasContract?: boolean
    isOperator?: boolean
    currency?: string
    images?: { url: string }[]
    dealType?: 'SALE' | 'RENTAL' | 'WANTED'
    condition?: string
    governorate?: string
    isPriceNegotiable?: boolean
    make?: string
    model?: string
    year?: number
    status?: string
  }
  entityType?: string | null
  /** True while the real price is still being fetched: show nothing instead of a wrong label. */
  priceLoading?: boolean
  onPress: () => void
  onClose?: () => void
}

const SERVICE_ENTITY_TYPES = new Set(['CAR_SERVICE', 'CAR_SERVICES', 'SERVICE', 'SERVICES'])

function isServiceEntity(entityType?: string | null): boolean {
  return SERVICE_ENTITY_TYPES.has((entityType ?? '').trim().toUpperCase())
}

const PILL_STYLES: Record<string, { label: string; bg: string; text: string }> = {
  SALE: { label: DEAL_TYPE_LABELS.SALE, bg: Colors.infoSoftBg, text: Colors.infoPrimary },
  RENTAL: { label: DEAL_TYPE_LABELS.RENTAL, bg: Colors.warningBg, text: Colors.amberText },
  WANTED: { label: DEAL_TYPE_LABELS.WANTED, bg: Colors.slateSubtleBg, text: Colors.slateText },
  SOLD: { label: 'تم البيع', bg: Colors.slateSubtleBg, text: Colors.slateMuted },
  RENTED: { label: 'تم التأجير', bg: Colors.warningBg, text: Colors.amberText },
  UNAVAILABLE: { label: 'غير متاح', bg: Colors.slateSubtleBg, text: Colors.slateMuted },
}

export const ListingBanner: React.FC<ListingBannerProps> = ({
  listing,
  entityType,
  priceLoading,
  onPress,
  onClose,
}) => {
  const imgUrl = listing.images?.[0]?.url ?? null
  const resolvedEntity = entityType ?? listing.entityType
  const fallbackIcon = listingBannerFallbackIcon(resolvedEntity)
  const normalizedStatus =
    typeof listing.status === 'string' ? listing.status.trim().toUpperCase() : undefined
  const isMutedState =
    normalizedStatus === 'SOLD' ||
    normalizedStatus === 'ARCHIVED' ||
    normalizedStatus === 'SUSPENDED'
  const isService = isServiceEntity(resolvedEntity)
  const isOperator =
    Boolean(listing.isOperator) || (resolvedEntity ?? '').trim().toUpperCase() === 'OPERATOR_LISTING'
  const hasPrice =
    (typeof listing.price === 'number' && listing.price > 0) ||
    (typeof listing.dailyPrice === 'number' && listing.dailyPrice > 0) ||
    (typeof listing.monthlyPrice === 'number' && listing.monthlyPrice > 0) ||
    (typeof listing.budgetMin === 'number' && listing.budgetMin > 0) ||
    (typeof listing.budgetMax === 'number' && listing.budgetMax > 0) ||
    (typeof listing.dailyRate === 'number' && listing.dailyRate > 0) ||
    (typeof listing.hourlyRate === 'number' && listing.hourlyRate > 0) ||
    (isService && typeof listing.priceTo === 'number' && listing.priceTo > 0)
  const price =
    priceLoading && !hasPrice
      ? ''
      : isService
        ? getServicePriceLabel({ price: listing.price, priceTo: listing.priceTo, currency: listing.currency })
        : formatListingPrice({
            dealType: listing.dealType,
            price: listing.price,
            dailyPrice: listing.dailyPrice,
            monthlyPrice: listing.monthlyPrice,
            budgetMin: listing.budgetMin,
            budgetMax: listing.budgetMax,
            dailyRate: listing.dailyRate,
            hourlyRate: listing.hourlyRate,
            currency: listing.currency,
            isOperator,
          }).priceText
  const pillKey =
    normalizedStatus === 'SOLD'
      ? 'SOLD'
      : normalizedStatus === 'RENTED'
        ? 'RENTED'
        : normalizedStatus === 'ARCHIVED' || normalizedStatus === 'SUSPENDED'
          ? 'UNAVAILABLE'
          : listing.dealType
  const basePill = pillKey ? PILL_STYLES[pillKey] : undefined
  const pill =
    basePill && pillKey === 'SALE' && listing.hasContract
      ? { ...basePill, label: BUS_CONTRACT_LABEL }
      : basePill

  const metaParts: string[] = []
  if (listing.year) {
    metaParts.push(String(listing.year))
  } else {
    const conditionSection = conditionSectionForEntityType(resolvedEntity)
    const conditionLabel =
      listing.condition && conditionSection
        ? getSectionConditionLabel(conditionSection, listing.condition)
        : undefined
    if (conditionLabel) metaParts.push(conditionLabel)
  }
  if (listing.governorate) {
    metaParts.push(listing.governorate)
  }
  const metaText = metaParts.join(' · ')

  return (
    <View style={s.wrapper}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          onPress()
        }}
        style={[s.card, isMutedState && s.cardMuted]}
        testID="chat-slim-listing-card"
        accessibilityRole="button"
        accessibilityLabel={listing.title || 'عرض الإعلان'}
      >
        <View style={s.thumbWrapper}>
          {imgUrl ? (
            <Image
              source={{ uri: imgUrl }}
              style={s.thumbImg}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={s.thumbFallback} testID="listing-banner-fallback">
              <Ionicons
                name={fallbackIcon}
                size={24}
                color={Colors.slateMuted}
                testID="listing-banner-fallback-icon"
              />
            </View>
          )}
        </View>

        <View style={s.content}>
          <Text style={s.title} numberOfLines={1}>
            {listing.title || 'إعلان بدون عنوان'}
          </Text>

          <View style={s.pricePillRow}>
            <Text style={[s.priceText, isMutedState && s.textMuted]} numberOfLines={1}>
              {price}
            </Text>
            {pill ? (
              <View style={[s.typePill, { backgroundColor: pill.bg }]} testID="chat-listing-type-pill">
                <Text style={[s.typePillText, { color: pill.text }]}>{pill.label}</Text>
              </View>
            ) : null}
          </View>

          {metaText ? (
            <Text style={s.metaText} numberOfLines={1}>
              {metaText}
            </Text>
          ) : null}
        </View>

        {onClose ? (
          <TouchableOpacity
            style={s.closeBtn}
            onPress={(e) => {
              e.stopPropagation()
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              onClose()
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            testID="chat-listing-close-btn"
            accessibilityRole="button"
            accessibilityLabel="إغلاق كرت الإعلان"
          >
            <Ionicons name="close" size={14} color={Colors.slateMuted} />
          </TouchableOpacity>
        ) : null}
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.slateSurface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.chatDivider,
  },
  card: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...Platform.select({
      ios: {
        shadowColor: Colors.slateHeading,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  cardMuted: {
    opacity: 0.65,
  },
  thumbWrapper: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: Colors.slateSubtleBg,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.slateSubtleBg,
  },
  content: {
    flex: 1,
    marginHorizontal: 10,
    justifyContent: 'center',
    gap: 2,
  },
  title: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  pricePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  priceText: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: Colors.primary,
    textAlign: 'left',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  textMuted: {
    color: Colors.slateMuted,
  },
  typePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typePillText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    includeFontPadding: false,
  },
  metaText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 17,
    color: Colors.slateText,
    textAlign: 'left',
    writingDirection: 'rtl',
    includeFontPadding: false,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.slateSubtleBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
})
