import React from 'react'
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Colors } from '../../constants/colors'
import { CardSystem } from '../../constants/cardSystem'
import { useAuthStore } from '../../store/authStore'
import { useFavoriteToggle } from '../../features/favorites/useFavoriteToggle'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'
import { formatDate } from '../../utils/format'
import { cardFavoriteLabel, listingCardAccessibilityLabel } from '../../utils/cardAccessibility'
import { getListingLocationText } from '../../utils/listingLocation'
import { isOwnListing } from '../../utils/isOwnListing'
import { formatNumberWestern } from '../../utils/numberFormat'
import { resolveImageBadgeCount } from './CardImageSwiper'
import { VerifiedBadge } from './VerifiedBadge'
import Animated from 'react-native-reanimated'
import { useHeartPulse } from './motion/useHeartPulse'
import { pickPrimaryBadge } from './listingCardBadges'
import { useCardPressFeedback } from './cardPressFeedback'
import type { ListingCardBaseProps } from './ListingCardBase'

/** The shade under the price: the bottom 45% of the photo (prototype .sc-shade). */
const SHADE_RATIO = 0.45
/** The small card photo is width / height 4:3 (prototype .sc-img). */
export const SMALL_CARD_IMAGE_ASPECT = 4 / 3
const MICRO_ASPECT = 16 / 10
export const MICRO_CARD_WIDTH = 132
const LOCATION_MAX_WIDTH = 76

type CompactProps = ListingCardBaseProps & { variant: 'small' | 'micro' }

/**
 * The home's small and micro cards, drawn as the approved prototype (Dec 12) draws them.
 * Small: photo 4:3 with one badge, the heart, the price and the photo count; the title,
 * two facts in one line, then the place and the time under a hairline.
 * Micro (the strips): photo 16:10 with one badge and the price; the title, and the place
 * when the strip asks for it. Neither has pills or a share button.
 * One badge only, the most important by CARD_BADGE_PRIORITY.
 */
export function ListingCardCompact({
  variant,
  item,
  title,
  priceLabel,
  location,
  onPress,
  displayImages = [],
  imageCount,
  hideImageCountBadge = false,
  placeholderIcon = 'car-sport',
  pills = [],
  badges = [],
  isSellerVerified = false,
  favoriteType,
  onFavorite,
  showLocation = false,
  style,
}: CompactProps) {
  const isMicro = variant === 'micro'
  const userId = useAuthStore((st) => st.user?.id)
  const isOwner = isOwnListing(item, userId)
  const resolvedType = favoriteTypeForCard(item, favoriteType)
  const { isFavorite, toggle } = useFavoriteToggle(resolvedType, item?.id, Boolean(item?.isFavorite), { title })

  const primaryUri = displayImages[0]
  const hasImage = Boolean(primaryUri)
  const badge = pickPrimaryBadge(badges)
  const countValue = imageCount === null ? null : imageCount ?? item?.imageCount ?? undefined
  const photoCount = hasImage ? resolveImageBadgeCount(displayImages, countValue, hideImageCountBadge) : null

  const resolvedLocation = location !== undefined ? location : getListingLocationText(item)
  const place = typeof resolvedLocation === 'string' ? resolvedLocation.trim() : ''
  const hasPlace = place.length > 0 && place !== 'موقع غير محدد'
  const facts = pills
    .slice(0, 2)
    .map((p) => p.label)
    .filter(Boolean)
    .join(' · ')
  const timeLabel = item?.createdAt ? formatDate(item.createdAt) : ''
  const isNewCondition = badges.some((b) => b.key === 'new')
  const showHeart = !isMicro && resolvedType !== null && !isOwner

  const heart = useHeartPulse()
  const pressFeedback = useCardPressFeedback()
  const handleFavorite = () => {
    toggle()
    heart.pulse(!isFavorite)
    onFavorite?.(!isFavorite)
  }

  return (
    <Pressable
      testID={`listing-card-${variant}`}
      onPress={onPress}
      {...pressFeedback}
      accessibilityRole="button"
      accessibilityLabel={listingCardAccessibilityLabel({ title, priceLabel, place: hasPlace ? place : null })}
      // The press shrink comes from the home's card motion (plan 6.6), so the card adds none.
      style={[s.card, isMicro ? s.cardMicro : s.cardSmall, style]}
    >
      <View
        testID="listing-card-compact-image"
        style={[s.image, { aspectRatio: isMicro ? MICRO_ASPECT : SMALL_CARD_IMAGE_ASPECT }]}
      >
        {hasImage ? (
          <>
            <Image
              source={{ uri: primaryUri }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              recyclingKey={primaryUri}
              cachePolicy="memory-disk"
            />
            <LinearGradient
              testID="listing-card-compact-shade"
              pointerEvents="none"
              colors={[Colors.scrimDark00, Colors.scrimDark30, Colors.scrimDark55]}
              locations={[0, 0.5, 1]}
              style={s.shade}
            />
          </>
        ) : (
          // No photo: the icon sits in the space above the price line, so they never meet.
          <View
            testID="listing-card-compact-placeholder"
            style={[s.placeholder, isMicro ? s.placeholderMicro : s.placeholderSmall]}
          >
            <Ionicons name={placeholderIcon} size={isMicro ? 18 : 22} color={Colors.textMuted} />
          </View>
        )}

        {badge && (
          <View
            testID={`listing-card-badge-${badge.key}`}
            style={[
              s.badge,
              isMicro ? s.badgeMicro : s.badgeSmall,
              { backgroundColor: badge.backgroundColor },
              badge.borderColor ? { borderColor: badge.borderColor } : null,
            ]}
          >
            <Text maxFontSizeMultiplier={CardSystem.maxFontScale}
              numberOfLines={1}
              style={[s.badgeText, isMicro ? s.badgeTextMicro : s.badgeTextSmall, { color: badge.textColor || Colors.white }]}
            >
              {badge.label}
            </Text>
          </View>
        )}

        {showHeart && (
          <TouchableOpacity
            testID="listing-card-favorite"
            style={s.heart}
            onPress={handleFavorite}
            {...pressFeedback}
            activeOpacity={0.8}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={cardFavoriteLabel(isFavorite)}
          >
            <Animated.View style={heart.style}>
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={14}
                color={isFavorite ? Colors.error : Colors.white}
              />
            </Animated.View>
          </TouchableOpacity>
        )}

        <View pointerEvents="none" style={isMicro ? s.infoMicro : s.infoSmall}>
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale}
            testID="listing-card-price"
            numberOfLines={1}
            style={[s.price, isMicro ? s.priceMicro : s.priceSmall, hasImage ? s.onShade : s.priceNoPhoto]}
          >
            {priceLabel}
          </Text>
          {!isMicro && photoCount !== null && photoCount > 0 && (
            <View testID="card-image-count-badge" style={s.count}>
              <Ionicons name="images-outline" size={10} color={Colors.white} />
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.countText}>{formatNumberWestern(photoCount)}</Text>
            </View>
          )}
        </View>
      </View>

      {isMicro ? (
        <View style={s.bodyMicro}>
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale} testID="listing-card-title" numberOfLines={1} style={s.titleMicro}>
            {title}
          </Text>
          {showLocation && hasPlace && (
            <View testID="listing-card-location-row" style={s.microPlace}>
              <Ionicons name="location-outline" size={10} color={Colors.textMuted} />
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1} style={s.mutedText}>
                {place}
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View style={s.bodySmall}>
          <Text maxFontSizeMultiplier={CardSystem.maxFontScale} testID="listing-card-title" numberOfLines={1} style={s.titleSmall}>
            {title}
          </Text>
          <View style={s.bottom}>
            <View style={s.factsRow}>
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} testID="listing-card-facts" numberOfLines={1} style={[s.mutedText, s.factsText]}>
                {facts}
              </Text>
              {isSellerVerified && <VerifiedBadge size={11} />}
            </View>
            <View style={s.metaRow}>
              <Text maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1} style={[s.mutedText, s.placeText]}>
                {hasPlace ? place : ''}
              </Text>
              <View style={s.timeWrap}>
                {isNewCondition && <View testID="listing-card-new-dot" style={s.newDot} />}
                {timeLabel ? <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={s.mutedText}>{timeLabel}</Text> : null}
              </View>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: CardSystem.glass.cardSolidBg,
    overflow: 'hidden',
    ...CardSystem.styles.border,
  },
  cardSmall: {
    width: '100%',
    flex: 1,
    borderRadius: CardSystem.radius.outer,
  },
  cardMicro: {
    width: MICRO_CARD_WIDTH,
    borderRadius: 12,
  },
  image: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.slateSubtleBg,
  },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: `${SHADE_RATIO * 100}%`,
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Room kept clear at the bottom for the price line (its height plus its gap).
  placeholderSmall: { bottom: 25 },
  placeholderMicro: { bottom: 20 },
  // `left` lands on the physical right under the app's forced RTL, as on the large card.
  badge: {
    position: 'absolute',
    zIndex: 6,
    borderRadius: CardSystem.radius.badge,
    borderWidth: 1,
    borderColor: Colors.whiteAlpha35,
    maxWidth: '70%',
    ...CardSystem.styles.badgeShadow,
  },
  badgeSmall: { top: 8, left: 8, paddingHorizontal: 7, paddingVertical: 1 },
  badgeMicro: { top: 6, left: 6, paddingHorizontal: 6, paddingVertical: 1 },
  badgeText: {
    fontFamily: 'Almarai_400Regular',
    writingDirection: 'rtl',
  },
  badgeTextSmall: { fontFamily: 'Almarai_400Regular', fontSize: 9, lineHeight: 13 },
  badgeTextMicro: { fontFamily: 'Almarai_400Regular', fontSize: 8, lineHeight: 12 },
  heart: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.scrimDark45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoSmall: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 7,
    zIndex: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  infoMicro: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 5,
    zIndex: 6,
  },
  price: {
    fontFamily: 'Almarai_800ExtraBold',
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  priceSmall: { fontFamily: 'Almarai_800ExtraBold', fontSize: 13, lineHeight: 18 },
  priceMicro: { fontFamily: 'Almarai_800ExtraBold', fontSize: 11, lineHeight: 15 },
  priceNoPhoto: { color: Colors.text },
  onShade: {
    textShadowColor: Colors.scrimDark65,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: Colors.scrimDark65,
    flexShrink: 0,
  },
  countText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.white,
  },
  bodySmall: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    justifyContent: 'space-between',
  },
  titleSmall: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  bottom: {},
  factsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginBottom: 6,
    minHeight: 13,
  },
  factsText: { flex: 1, minWidth: 0 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  placeText: { maxWidth: LOCATION_MAX_WIDTH },
  timeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  newDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  mutedText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 9,
    lineHeight: 13,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  bodyMicro: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  titleMicro: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  microPlace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
    minWidth: 0,
  },
})
