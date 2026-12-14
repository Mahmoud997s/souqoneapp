import React, { useState, useRef, useCallback } from 'react'
import { buildListingShareUrl } from '../../navigation/listingRoutes'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Pressable,
  Share,
  StyleProp,
  ViewStyle,
  LayoutChangeEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import Animated from 'react-native-reanimated'
import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import * as CardSystemModule from '../../constants/cardSystem'
import {
  CardSystem,
  CARD_IMAGE_SHADE_RATIO,
  CARD_SPEC_PILL_LIMIT,
} from '../../constants/cardSystem'
import { useAuthStore } from '../../store/authStore'
import { useFavoriteToggle } from '../../features/favorites/useFavoriteToggle'
import { favoriteTypeForCard } from '../../features/favorites/favoriteEntityTypes'
import { formatDate } from '../../utils/format'
import { getListingLocationText } from '../../utils/listingLocation'
import {
  CARD_NEGOTIABLE_LABEL,
  CARD_SHARE_LABEL,
  cardFavoriteLabel,
  listingCardAccessibilityLabel,
} from '../../utils/cardAccessibility'
import { isOwnListing } from '../../utils/isOwnListing'
import { CardImageSwiper, ImageCountBadge, resolveImageBadgeCount } from './CardImageSwiper'
import { CardQuickChatButton } from './CardQuickChatButton'
import { VerifiedBadge } from './VerifiedBadge'
import { CardAvatar } from './CardAvatar'
import { GlassSurface, useGlassSupport, type GlassSupport } from '../navigation/glassSupport'
import { areListingCardBasePropsEqual } from '../../utils/cardMemoComparison'
import { ListingCardCompact } from './ListingCardCompact'
import { useCardPressFeedback } from './cardPressFeedback'
import { useHeartPulse } from './motion/useHeartPulse'
import type { UnifiedCardItem } from '../../types/unified-card.types'

/**
 * A spec pill under the title: words only, no icon (his pick on Dec 11). "مع سائق" and
 * "بيع مع عقد تشغيل" are photo pills (`badges`), not spec pills.
 */
export interface ListingCardPill {
  key: string
  label: string
  variant?: 'neutral' | 'blue' | 'amber' | 'green' | 'red' | 'orange'
  textColor?: string
}

export interface ListingCardBadge {
  key: string
  label: string
  backgroundColor: string
  textColor?: string
  iconName?: string
  borderColor?: string
}

/** 'small' and 'micro' are the home's compact cards (ListingCardCompact); 'standard' is the full card. */
export type ListingCardVariant = 'standard' | 'small' | 'micro'

export interface ListingCardBaseProps {
  item: UnifiedCardItem
  title: string
  priceLabel: string
  isPriceNegotiable?: boolean
  location?: string
  onPress: () => void
  displayImages?: string[]
  imageCount?: number | null
  hideImageCountBadge?: boolean
  placeholderIcon?: keyof typeof Ionicons.glyphMap
  pills?: ListingCardPill[]
  badges?: ListingCardBadge[]
  customBadges?: React.ReactNode
  maxChips?: number
  isSellerVerified?: boolean
  isSold?: boolean
  status?: string
  fullWidth?: boolean
  gridMode?: boolean
  actionMenu?: React.ReactNode
  cardActions?: React.ReactNode
  ownerActions?: React.ReactNode
  disableImageSwipe?: boolean
  shareMessage?: string
  titleNumberOfLines?: number
  imageHeight?: number
  compactBody?: boolean
  /** Search results: no seller photo or name (the time and the chat button stay). */
  hideSeller?: boolean
  favoriteType?: string
  /** Notification callback fired AFTER the toggle pipeline executes. MUST NEVER perform the API call. */
  onFavorite?: (isFav: boolean) => void
  liquidGlass?: boolean
  pillNativeGlass?: boolean
  glassSupport?: GlassSupport
  initialCardWidth?: number
  style?: StyleProp<ViewStyle>
  /** The compact home cards: no pills, no share, one badge (approved prototype, Dec 12). */
  variant?: ListingCardVariant
  /** Micro card only: a place line under the title (the nearby services strip). */
  showLocation?: boolean
}

const PILL_PAD_H = 5
const PILL_PAD_V = 2.5
const PILL_PAD_V_COMPACT = 2
/** A pill's border, top and bottom (pillNeutral and pillGlass both draw a 1pt border). */
const PILL_BORDER = 1
/** One pill's height: the pill row is exactly one pill tall, as before, so the card keeps its height. */
const PILL_ROW_HEIGHT = PILL_PAD_V * 2 + PILL_BORDER * 2 + CardSystem.typography.pillText.lineHeight
const PILL_ROW_HEIGHT_COMPACT =
  PILL_PAD_V_COMPACT * 2 + PILL_BORDER * 2 + CardSystem.typography.pillText.lineHeight

interface CardPillGlassLayerProps {
  testID: string
  nativeGlass: boolean
  support: GlassSupport
}

function CardPillGlassLayer({
  testID,
  nativeGlass,
  support,
}: CardPillGlassLayerProps) {
  if (nativeGlass) {
    return (
      <GlassSurface
        testID={testID}
        variant="capsule"
        borderRadius={CardSystem.glass.capsuleRadius}
        noBorder={true}
        support={support}
      />
    )
  }

  return (
    <View
      testID={`${testID}-layered-wash`}
      pointerEvents="none"
      style={s.pillLayeredWash}
    >
      <View
        testID={`${testID}-top-highlight`}
        style={s.pillTopHighlight}
      />
    </View>
  )
}

export function computeInitialCardWidth(
  fullWidth: boolean = false,
  initialCardWidth?: number
): number {
  if (typeof initialCardWidth === 'number' && initialCardWidth > 0) {
    return initialCardWidth
  }
  const windowWidth = Dimensions.get('window').width || 390
  if (fullWidth) {
    // Browse lists use paddingHorizontal: Spacing.space4 (16 * 2 = 32px) + card 1px border on each side (2px)
    return Math.max(0, windowWidth - 34)
  }
  // Horizontal carousel cards use width: Dimensions.get('window').width * 0.6 + 1px border on each side (2px)
  return Math.max(0, Math.round(windowWidth * 0.6) - 2)
}

const ListingCardBaseComponent = ({
  item,
  title,
  priceLabel,
  isPriceNegotiable = false,
  location,
  onPress,
  displayImages = [],
  imageCount,
  hideImageCountBadge = false,
  placeholderIcon = 'car-sport',
  pills = [],
  badges = [],
  customBadges,
  maxChips = CARD_SPEC_PILL_LIMIT,
  isSellerVerified = false,
  isSold = false,
  status = 'ACTIVE',
  fullWidth = false,
  gridMode = false,
  actionMenu,
  cardActions,
  ownerActions,
  disableImageSwipe = false,
  shareMessage,
  titleNumberOfLines = 1,
  imageHeight,
  compactBody = false,
  hideSeller = false,
  favoriteType,
  onFavorite,
  liquidGlass = true,
  pillNativeGlass,
  glassSupport,
  initialCardWidth,
  style,
}: ListingCardBaseProps) => {
  const effectivePillNativeGlass =
    pillNativeGlass ?? CardSystemModule.CARD_PILL_NATIVE_GLASS
  // At most maxChips spec pills, with no "+N".
  const visiblePills = pills.slice(0, Math.max(0, maxChips))
  const router = useRouter()
  const { user } = useAuthStore()
  const pressFeedback = useCardPressFeedback()
  const hookGlass = useGlassSupport(Boolean(liquidGlass && !glassSupport))
  const glass = glassSupport ?? hookGlass
  const isOwner = isOwnListing(item, user?.id)
  const resolvedType = favoriteTypeForCard(item, favoriteType)
  const targetId = item?.id
  const { isFavorite: isFav, toggle: toggleFavorite } = useFavoriteToggle(
    resolvedType,
    targetId,
    Boolean(item?.isFavorite),
    { title }
  )

  const heart = useHeartPulse()
  const handleFavorite = () => {
    if (isOwner) return
    toggleFavorite()
    heart.pulse(!isFav)
    onFavorite?.(!isFav)
  }
  const [cardWidth, setCardWidth] = useState(() =>
    computeInitialCardWidth(fullWidth, initialCardWidth)
  )

  const handleImageContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const measuredWidth = e.nativeEvent.layout.width
    if (measuredWidth > 0) {
      setCardWidth((prev) => (Math.abs(measuredWidth - prev) > 0.5 ? measuredWidth : prev))
    }
  }, [])

  const resolvedLocation = location !== undefined ? location : getListingLocationText(item)
  const trimmedLocation = typeof resolvedLocation === 'string' ? resolvedLocation.trim() : ''
  const hasLocation =
    trimmedLocation.length > 0 && trimmedLocation !== 'موقع غير محدد'
  const listingStatus = status || item?.status || 'ACTIVE'
  const isActuallySold = isSold || listingStatus === 'SOLD'
  // VoiceOver reads the card once, from its details: title, price, negotiable, place (plan G6).
  const cardLabel = listingCardAccessibilityLabel({
    title,
    priceLabel,
    negotiable: isPriceNegotiable,
    place: hasLocation ? trimmedLocation : null,
    sold: isActuallySold,
  })

  const effectiveImageCount: number | null | undefined =
    imageCount === null
      ? null
      : imageCount ??
        item?.imageCount ??
        (displayImages.length > 0 ? displayImages.length : undefined)



  const handleShare = async () => {
    try {
      await Share.share({
        message:
          shareMessage ||
          `شاهد هذا الإعلان على سوق ون: ${title}\nالسعر: ${priceLabel}\n${buildListingShareUrl(favoriteType ?? item.category, item.id)}`,
      })
    } catch {
      // User dismissed share sheet or platform error
    }
  }

  const imageContainerHeight = imageHeight
    ? imageHeight
    : fullWidth
    ? CardSystem.fullWidthHeight
    : CardSystem.aspectRatioHeight

  const hasImage = displayImages.length > 0
  const imageBadgeCount = hasImage
    ? resolveImageBadgeCount(displayImages, effectiveImageCount, hideImageCountBadge)
    : null
  const sellerName = typeof item?.sellerName === 'string' ? item.sellerName.trim() : ''
  const showSeller = !hideSeller && sellerName.length > 0
  // A verified seller with no name on the row still gets the mark (not in search, which shows the time only).
  const showVerifiedAlone = !hideSeller && !showSeller && isSellerVerified
  const timeLabel = item?.createdAt ? formatDate(item.createdAt) : ''
  const chatEntityType = item?.contactEntityType
  const showQuickChat =
    !compactBody && !isOwner && !ownerActions && Boolean(chatEntityType) && Boolean(targetId)

  // A light shade under the price (bottom 40%, up to black 55%), so the photo stays visible;
  // the halo on the text keeps it readable on bright photos. Drawn under the dots and the count.
  const imageShade = (
    <LinearGradient
      testID="listing-card-image-shade"
      pointerEvents="none"
      colors={[Colors.scrimDark00, Colors.scrimDark30, Colors.scrimDark55]}
      locations={[0, 0.5, 1]}
      style={[
        s.imageShade,
        { height: Math.round(imageContainerHeight * CARD_IMAGE_SHADE_RATIO) },
      ]}
    />
  )

  return (
    <View
      testID="listing-card-root"
      style={[
        s.card,
        liquidGlass && s.cardLiquidGlass,
        fullWidth && s.cardFullWidth,
        gridMode && s.cardGridMode,
        style,
      ]}
    >
      {/* ── IMAGE SECTION ── */}
      <View
        testID="listing-card-image-container"
        style={[
          s.imageContainer,
          imageHeight
            ? { height: imageHeight, aspectRatio: undefined }
            : fullWidth
            ? s.imageContainerFullWidth
            : s.imageContainerAspect,
        ]}
        // Only the swiping photo needs the measured width; a still photo would only redraw the card.
        onLayout={disableImageSwipe ? undefined : handleImageContainerLayout}
      >
        {hasImage ? (
          <CardImageSwiper
            images={displayImages}
            imageCount={effectiveImageCount}
            hideImageCountBadge={true}
            cardWidth={cardWidth}
            imageHeight={imageHeight}
            fullWidth={fullWidth}
            disableImageSwipe={disableImageSwipe}
            onPress={onPress}
            shade={imageShade}
            dotsBottom={4}
            hiddenFromAccessibility
          />
        ) : (
          <Pressable
            testID="listing-card-image-placeholder"
            onPress={onPress}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            {...pressFeedback}
            style={[
              s.imagePlaceholder,
              imageHeight
                ? { height: imageHeight, aspectRatio: undefined }
                : fullWidth
                ? s.imageContainerFullWidth
                : undefined,
            ]}
          >
            <View style={s.imagePlaceholderIconCircle}>
              <Ionicons
                name={placeholderIcon}
                size={28}
                color={Colors.primary}
              />
            </View>
            <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.imagePlaceholderText}>لا توجد صورة</Text>
          </Pressable>
        )}

        {/* Price, "قابل للتفاوض" and the place on the photo; the photo count at the other end */}
        <View
          testID="listing-card-image-info"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={s.imageInfoRow}
        >
          <View style={s.imageInfoMain}>
            <View style={s.imagePriceLine}>
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale}
                testID="listing-card-price"
                numberOfLines={1}
                style={[s.imagePrice, hasImage ? s.onShadeText : s.imagePriceNoPhoto]}
              >
                {priceLabel}
              </Text>
              {isPriceNegotiable && (
                <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale}
                  testID="listing-card-negotiable"
                  numberOfLines={1}
                  style={[s.imageNegotiable, hasImage ? s.onShadeText : s.imageNegotiableNoPhoto]}
                >
                  {CARD_NEGOTIABLE_LABEL}
                </Text>
              )}
            </View>
            {hasLocation && (
              <View testID="listing-card-location-row" style={s.imageLocationRow}>
                <Ionicons
                  name="location-outline"
                  size={12}
                  color={hasImage ? Colors.whiteAlpha90 : Colors.textMuted}
                />
                <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale}
                  numberOfLines={1}
                  style={[s.imageLocation, hasImage ? s.onShadeText : s.imageLocationNoPhoto]}
                >
                  {trimmedLocation}
                </Text>
              </View>
            )}
          </View>
          <ImageCountBadge count={imageBadgeCount} style={s.imageCountInRow} />
        </View>

        {/* Action Buttons (Share & Favorite) */}
        <View style={s.actionsContainer}>
          <TouchableOpacity
            testID="listing-card-share"
            accessibilityRole="button"
            accessibilityLabel={CARD_SHARE_LABEL}
            style={[s.actionBtn, liquidGlass && s.actionBtnGlass]}
            onPress={handleShare}
            {...pressFeedback}
            activeOpacity={0.8}
          >
            <Ionicons
              name={liquidGlass ? 'share-social-outline' : 'share-social'}
              size={15}
              color={liquidGlass ? Colors.primary : Colors.white}
            />
          </TouchableOpacity>
          {resolvedType !== null && !isOwner && (
            <TouchableOpacity
              style={[s.actionBtn, liquidGlass && s.actionBtnGlass]}
              testID="listing-card-favorite"
              accessibilityRole="button"
              accessibilityLabel={cardFavoriteLabel(isFav)}
              onPress={handleFavorite}
              {...pressFeedback}
              activeOpacity={0.8}
            >
              <Animated.View style={heart.style}>
                <Ionicons
                  name={isFav ? 'heart' : 'heart-outline'}
                  size={16}
                  color={isFav ? Colors.error : liquidGlass ? Colors.primary : Colors.white}
                />
              </Animated.View>
            </TouchableOpacity>
          )}
        </View>

        {/* Sold Visual Overlay */}
        {isActuallySold && (
          <View style={[StyleSheet.absoluteFill, s.soldOverlay]}>
            <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
            <View style={s.soldRibbon}>
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.soldRibbonText}>مباع</Text>
            </View>
          </View>
        )}

        {/* Badges Overlay */}
        <View style={s.badgesContainer}>
          {listingStatus === 'SOLD' && (
            <View style={[s.badge, { backgroundColor: Colors.error }]}>
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={[s.badgeTxt, { color: Colors.white }]}>مباع</Text>
            </View>
          )}
          {listingStatus === 'ARCHIVED' && (
            <View style={[s.badge, { backgroundColor: Colors.textMuted }]}>
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={[s.badgeTxt, { color: Colors.white }]}>مؤرشف</Text>
            </View>
          )}
          {listingStatus === 'SUSPENDED' && (
            <View style={[s.badge, { backgroundColor: Colors.warning }]}>
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={[s.badgeTxt, { color: Colors.white }]}>معلق</Text>
            </View>
          )}

          {badges.map((b) => (
            <View
              key={b.key}
              testID={`listing-card-badge-${b.key}`}
              style={[
                s.badge,
                { backgroundColor: b.backgroundColor },
                b.borderColor && { borderColor: b.borderColor },
              ]}
            >
              {b.iconName && (
                <Ionicons
                  name={b.iconName as keyof typeof Ionicons.glyphMap}
                  size={10}
                  color={b.textColor || Colors.white}
                  style={s.badgeIcon}
                />
              )}
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={[s.badgeTxt, { color: b.textColor || Colors.white }]}>
                {b.label}
              </Text>
            </View>
          ))}

          {customBadges}
        </View>

        {/* Optional Action Menu */}
        {actionMenu && <View style={s.actionMenuContainer}>{actionMenu}</View>}
      </View>

      {/* ── DETAILS SECTION ── */}
      <Pressable
        testID="listing-card-details"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={cardLabel}
        {...pressFeedback}
        style={[
          s.cardDetails,
          compactBody && s.cardDetailsCompact,
        ]}
      >
        <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale}
          style={[s.cardTitle, compactBody && s.cardTitleCompact]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {title}
        </Text>

        {/* Spec pills: one line of fixed height. Each pill is as wide as its words; a pill that
            does not fit wraps to a second line that the row hides, so no pill shows "...". */}
        <View
          testID="listing-card-pill-row"
          style={[
            s.detailsList,
            compactBody && s.detailsListCompact,
            visiblePills.length > 0 && {
              height: compactBody ? PILL_ROW_HEIGHT_COMPACT : PILL_ROW_HEIGHT,
            },
          ]}
        >
          {visiblePills.map((pill) => (
            <View
              key={pill.key}
              testID={`listing-card-pill-wrap-${pill.key}`}
              style={[
                s.detailPill,
                compactBody && s.detailPillCompact,
                liquidGlass ? s.pillGlass : s.pillNeutral,
              ]}
            >
              {liquidGlass && (
                <CardPillGlassLayer
                  testID={`listing-card-pill-${pill.key}`}
                  nativeGlass={effectivePillNativeGlass}
                  support={glass}
                />
              )}
              <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale}
                style={[s.detailText, { color: pill.textColor || Colors.text2 }]}
                numberOfLines={1}
                ellipsizeMode="clip"
              >
                {pill.label}
              </Text>
            </View>
          ))}
        </View>

        {compactBody ? (
          (showSeller || showVerifiedAlone || timeLabel.length > 0) && (
            <View testID="listing-card-seller-line" style={s.sellerLine}>
              {showVerifiedAlone && <VerifiedBadge size={11} />}
              {showSeller && (
                <>
                  <CardAvatar name={sellerName} uri={item?.sellerAvatarUrl} size={16} testIDPrefix="listing-card-seller" />
                  <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.sellerLineName} numberOfLines={1}>
                    {sellerName}
                  </Text>
                  {isSellerVerified && <VerifiedBadge size={11} />}
                </>
              )}
              {showSeller && timeLabel.length > 0 && (
                <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.dotSeparator}>•</Text>
              )}
              {timeLabel.length > 0 && (
                <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.sellerLineTime} numberOfLines={1}>
                  {timeLabel}
                </Text>
              )}
            </View>
          )
        ) : (
          (showSeller || showVerifiedAlone || timeLabel.length > 0 || showQuickChat) && (
            <View
              testID="listing-card-seller-row"
              style={[s.sellerRow, liquidGlass && s.sellerRowGlass]}
            >
              {showSeller ? (
                <View style={s.sellerInfo}>
                  <CardAvatar name={sellerName} uri={item?.sellerAvatarUrl} size={24} testIDPrefix="listing-card-seller" />
                  <View style={s.sellerTextCol}>
                    <View style={s.sellerNameLine}>
                      <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.sellerName} numberOfLines={1}>
                        {sellerName}
                      </Text>
                      {isSellerVerified && <VerifiedBadge size={13} />}
                    </View>
                    {timeLabel.length > 0 && (
                      <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.sellerTime} numberOfLines={1}>
                        {timeLabel}
                      </Text>
                    )}
                  </View>
                </View>
              ) : timeLabel.length > 0 || showVerifiedAlone ? (
                <View testID="listing-card-time" style={s.timeOnly}>
                  {showVerifiedAlone && <VerifiedBadge size={13} />}
                  {timeLabel.length > 0 && (
                    <>
                      <Ionicons name="time-outline" size={12} color={Colors.textMuted} />
                      <Text maxFontSizeMultiplier={CardSystemModule.CardSystem.maxFontScale} style={s.timeTxt} numberOfLines={1}>
                        {timeLabel}
                      </Text>
                    </>
                  )}
                </View>
              ) : (
                <View style={s.sellerInfo} />
              )}
              {showQuickChat && chatEntityType && targetId ? (
                <CardQuickChatButton entityType={chatEntityType} entityId={targetId} />
              ) : null}
            </View>
          )
        )}

        {(ownerActions || cardActions) && (
          <View testID="listing-card-owner-actions-row" style={s.cardActionsRow}>
            {ownerActions ?? cardActions}
          </View>
        )}
      </Pressable>
    </View>
  )
}

/**
 * Picks the card shape before any hook runs, so each shape keeps its own hook order:
 * the compact home cards draw ListingCardCompact, everything else the full card.
 */
function ListingCardBaseSwitch(props: ListingCardBaseProps) {
  if (props.variant === 'small' || props.variant === 'micro') {
    return <ListingCardCompact {...props} variant={props.variant} />
  }
  return <ListingCardBaseComponent {...props} />
}

export const ListingCardBase = React.memo(
  ListingCardBaseSwitch,
  areListingCardBasePropsEqual
)

const s = StyleSheet.create({
  card: {
    width: Dimensions.get('window').width * 0.6,
    backgroundColor: Colors.white,
    borderRadius: CardSystem.radius.outer,
    alignSelf: 'flex-start',
    ...CardSystem.styles.border,
    overflow: 'hidden',
    ...CardSystem.styles.softShadow,
  },
  cardLiquidGlass: {
    backgroundColor: CardSystem.glass.cardSolidBg,
    borderColor: CardSystem.glass.cardBorderColor,
  },
  cardFullWidth: {
    width: '100%',
    alignSelf: 'stretch',
  },
  cardGridMode: {
    width: '100%',
    flex: 1,
  },
  imageContainer: {
    width: '100%',
    position: 'relative',
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  imageContainerFullWidth: {
    height: CardSystem.fullWidthHeight,
    aspectRatio: undefined,
  },
  imageContainerAspect: {
    height: CardSystem.aspectRatioHeight,
    aspectRatio: undefined,
  },
  imagePlaceholder: {
    width: '100%',
    height: CardSystem.aspectRatioHeight,
    backgroundColor: Colors.slateSubtleBg,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  imagePlaceholderIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  actionsContainer: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 10,
    flexDirection: 'row',
    gap: 6,
  },
  actionBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.scrimDark30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnGlass: {
    ...CardSystem.styles.glassActionButton,
  },
  soldOverlay: {
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  soldRibbon: {
    backgroundColor: Colors.iosRedSoft90,
    paddingVertical: 6,
    paddingHorizontal: 32,
    transform: [{ rotate: '-12deg' }],
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.whiteAlpha40,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  soldRibbonText: {
    color: Colors.white,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 18,
    letterSpacing: 1,
  },
  badgesContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 75,
    flexDirection: 'row',
    gap: 5,
    flexWrap: 'wrap',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: CardSystem.radius.badge,
    borderWidth: 1,
    borderColor: Colors.whiteAlpha35,
    ...CardSystem.styles.badgeShadow,
  },
  badgeIcon: {
    marginRight: 2,
  },
  badgeTxt: {
    // Regular weight on the photo pill (stage 3 card look).
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 15,
    color: Colors.white,
    writingDirection: 'rtl',
  },
  actionMenuContainer: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    zIndex: 30,
    elevation: 6,
  },
  cardDetails: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
  },
  cardDetailsCompact: {
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 7,
  },
  cardTitle: {
    ...CardSystem.typography.title,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginBottom: 8,
  },
  cardTitleCompact: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },

  // ── On the photo: shade, price, place, photo count ──
  imageShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  imageInfoRow: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    zIndex: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  imageInfoMain: {
    flex: 1,
    minWidth: 0,
  },
  imagePriceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  imagePrice: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.white,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  imagePriceNoPhoto: {
    color: Colors.text,
  },
  imageNegotiable: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 10,
    lineHeight: 15,
    color: Colors.whiteAlpha90,
    writingDirection: 'rtl',
    flexShrink: 0,
  },
  imageNegotiableNoPhoto: {
    color: Colors.primary,
  },
  imageLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  imageLocation: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 15,
    color: Colors.whiteAlpha90,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  imageLocationNoPhoto: {
    color: Colors.textMuted,
  },
  onShadeText: {
    textShadowColor: Colors.scrimDark65,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  imageCountInRow: {
    position: 'relative',
    left: 0,
    bottom: 0,
  },

  detailsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 3.5,
    marginBottom: 10,
    overflow: 'hidden',
  },
  detailsListCompact: {
    marginBottom: 4,
  },
  detailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PILL_PAD_H,
    paddingVertical: PILL_PAD_V,
    borderRadius: CardSystem.radius.inner,
    flexShrink: 0,
    maxWidth: '100%',
  },
  detailPillCompact: {
    paddingVertical: PILL_PAD_V_COMPACT,
  },
  pillGlass: {
    backgroundColor: 'transparent',
    borderRadius: CardSystem.glass.capsuleRadius,
    borderWidth: 1,
    borderColor: CardSystem.glass.capsuleBorderColor,
    overflow: 'hidden',
  },
  pillLayeredWash: {
    ...StyleSheet.absoluteFill,
    borderRadius: CardSystem.glass.capsuleRadius,
    backgroundColor: CardSystem.glass.capsuleBlurWashBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CardSystem.glass.capsuleBorderColor,
  },
  pillTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.white,
  },
  pillNeutral: CardSystem.styles.pillNeutral,
  detailText: {
    ...CardSystem.typography.pillText,
    // Regular weight inside the pills (stage 3 card look).
    fontFamily: 'Almarai_400Regular',
    color: Colors.text2,
    writingDirection: 'rtl',
  },

  // ── Seller: photo or first letter, name, verified mark, time; the quick chat button ──
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 30,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBg,
  },
  sellerRowGlass: {
    borderTopColor: CardSystem.glass.dividerColor,
  },
  sellerInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sellerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  sellerNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  sellerName: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  sellerTime: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  sellerLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 16,
  },
  sellerLineName: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  sellerLineTime: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.textMuted,
    writingDirection: 'rtl',
    flexShrink: 0,
  },
  dotSeparator: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 10,
    lineHeight: 14,
    color: Colors.textMuted,
  },
  timeOnly: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeTxt: {
    ...CardSystem.typography.subtitle,
    color: Colors.textMuted,
    writingDirection: 'rtl',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
})

export const listingCardBaseStyles = s

