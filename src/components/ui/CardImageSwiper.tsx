import React, { useMemo } from 'react'
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  StyleProp,
  ViewStyle,
} from 'react-native'
import { Image } from 'expo-image'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { CardSystem } from '../../constants/cardSystem'
import { physicalRightStyle, physicalRowDirection } from '../../utils/physicalDirection'
import { useGestureSwiper } from '../../hooks/useGestureSwiper'
import { cardImageUrl } from '../../utils/cardImageUrl'
import { formatNumberWestern } from '../../utils/numberFormat'
import { useCardPressFeedback } from './cardPressFeedback'

export interface CardImageSwiperProps {
  /** Array of image URLs to display */
  images: string[]
  /**
   * Optional total count of images when images array is truncated.
   * Pass `null` when the true count is unknown (e.g. similar endpoints without `_count.images`)
   * to hide the photo count badge rather than guessing.
   */
  imageCount?: number | null
  /** Explicit flag to hide the photo count badge (e.g. when real count is unknown) */
  hideImageCountBadge?: boolean
  /** Measured width of the card container in pixels */
  cardWidth: number
  /** Optional custom image height */
  imageHeight?: number
  /** Whether the card is rendered in full-width mode */
  fullWidth?: boolean
  /** When true, disables multi-image swiping and shows a static primary image */
  disableImageSwipe?: boolean
  /** Optional manual gesture direction override */
  invertedGesture?: boolean
  /** Callback fired when the card/image is tapped without panning */
  onPress?: () => void
  /** Callback fired when the active image index changes */
  onActiveIndexChange?: (index: number) => void
  /** Additional container style */
  style?: StyleProp<ViewStyle>
  /**
   * Drawn right above the photos and under the dots and the count badge (the listing
   * card's dark shade), so the dots stay bright.
   */
  shade?: React.ReactNode
  /** Distance of the dots from the bottom edge (default 10). */
  dotsBottom?: number
  /**
   * The card reads its title, price and place from one place, so the photo tap
   * area is left out of VoiceOver (plan G6).
   */
  hiddenFromAccessibility?: boolean
}

const HIDDEN_FROM_ACCESSIBILITY = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const

const NOT_HIDDEN = {} as const

interface StaticCardImageProps {
  primaryUri?: string
  badgeCount: number | null
  disableImageSwipe: boolean
  containerHeightStyle: ViewStyle
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  shade?: React.ReactNode
  hiddenFromAccessibility?: boolean
}

/**
 * The photo count a card shows: null hides the badge. An explicit `imageCount` wins
 * (null = unknown), else the number of images the card has.
 */
export function resolveImageBadgeCount(
  images: readonly string[],
  imageCount: number | null | undefined,
  hideImageCountBadge: boolean = false
): number | null {
  if (hideImageCountBadge || imageCount === null) return null
  if (imageCount !== undefined) return imageCount
  return images.length > 0 ? images.length : null
}

export function ImageCountBadge({
  count,
  style,
}: {
  count: number | null
  style?: StyleProp<ViewStyle>
}) {
  if (count === null || count < 1) return null
  return (
    <View style={[styles.imageCountBadge, style]} testID="card-image-count-badge">
      <Ionicons name="images-outline" size={11} color={Colors.white} />
      <Text maxFontSizeMultiplier={CardSystem.maxFontScale} style={styles.imageCountText}>{formatNumberWestern(count)}</Text>
    </View>
  )
}

function StaticCardImage({
  primaryUri,
  badgeCount,
  disableImageSwipe,
  containerHeightStyle,
  onPress,
  style,
  shade,
  hiddenFromAccessibility,
}: StaticCardImageProps) {
  const pressFeedback = useCardPressFeedback()
  return (
    <Pressable
      onPress={onPress}
      {...pressFeedback}
      style={[styles.container, containerHeightStyle, style]}
      testID={disableImageSwipe ? 'card-image-static' : 'card-image-single'}
      {...(hiddenFromAccessibility ? HIDDEN_FROM_ACCESSIBILITY : NOT_HIDDEN)}
    >
      <Image
        source={{ uri: primaryUri && cardImageUrl(primaryUri, 'large') }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        recyclingKey={primaryUri}
        cachePolicy="memory-disk"
        priority="high"
      />
      {shade}
      <ImageCountBadge count={badgeCount} />
    </Pressable>
  )
}

interface SwipeableCardImagesProps {
  images: string[]
  count: number
  badgeCount: number | null
  cardWidth: number
  containerHeightStyle: ViewStyle
  invertedGesture?: boolean
  onPress?: () => void
  onActiveIndexChange?: (index: number) => void
  style?: StyleProp<ViewStyle>
  shade?: React.ReactNode
  dotsBottom?: number
  hiddenFromAccessibility?: boolean
}

function SwipeableCardImages({
  images,
  count,
  badgeCount,
  cardWidth,
  containerHeightStyle,
  invertedGesture,
  onPress,
  onActiveIndexChange,
  style,
  shade,
  dotsBottom,
  hiddenFromAccessibility,
}: SwipeableCardImagesProps) {
  const { panGesture, animatedTrackStyle, activeIndex } = useGestureSwiper({
    count,
    step: cardWidth,
    invertedGesture,
    onActiveIndexChange,
    paging: true,
    trackPendingIndex: true,
  })

  // Tap gesture composed exclusively with pan gesture:
  // If user drags, pan wins. If user taps (< 250ms, < 10px movement), tap wins.
  const tapGesture = useMemo(() => {
    return Gesture.Tap()
      .maxDuration(250)
      .runOnJS(true)
      .onEnd(() => {
        onPress?.()
      })
  }, [onPress])

  const composedGesture = useMemo(() => {
    if (!onPress) return panGesture
    return Gesture.Exclusive(panGesture, tapGesture)
  }, [panGesture, tapGesture, onPress])

  return (
    <GestureDetector gesture={composedGesture}>
      <View
        style={[styles.container, containerHeightStyle, style]}
        testID="card-image-swipeable"
        {...(hiddenFromAccessibility ? HIDDEN_FROM_ACCESSIBILITY : NOT_HIDDEN)}
      >
        <Animated.View style={[styles.track, animatedTrackStyle]}>
          {images.map((img, i) => {
            const isMountedNeighbour = Math.abs(i - activeIndex) <= 1
            return (
              <View
                key={i}
                testID={`card-image-slide-${i}`}
                style={[
                  styles.imageSlide,
                  {
                    width: cardWidth,
                    ...physicalRightStyle(i * cardWidth),
                  },
                ]}
              >
                {isMountedNeighbour ? (
                  <Image
                    source={{ uri: img }}
                    style={styles.imageFill}
                    contentFit="cover"
                    recyclingKey={img}
                    cachePolicy="memory-disk"
                    priority={i === 0 ? 'high' : 'normal'}
                  />
                ) : null}
              </View>
            )
          })}
        </Animated.View>

        {shade}

        {/* Pagination Dots */}
        <View
          pointerEvents="none"
          testID="card-image-swiper-dots"
          style={[
            styles.dotsWrapper,
            { flexDirection: physicalRowDirection() },
            dotsBottom !== undefined && { bottom: dotsBottom },
          ]}
        >
          {images.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, activeIndex === i && styles.activeDot]}
            />
          ))}
        </View>
        <ImageCountBadge count={badgeCount} />
      </View>
    </GestureDetector>
  )
}

/**
 * CardImageSwiper
 *
 * Zero-RTL-dependent image swiper for listing cards.
 * Replaces native ScrollView horizontal pagingEnabled with Gesture.Pan() and Reanimated.
 *
 * - Direct physical touch tracking: swiping right pulls right, swiping left pulls left.
 * - Paging snap: snaps cleanly to each image page.
 * - Physical pagination dots: aligned to physical right-to-left layout matching the images.
 * - Tap support: taps trigger onPress without conflicting with the swipe gesture.
 * - Static fast-path: when disableImageSwipe is true (or count <= 1 or cardWidth <= 0),
 *   renders StaticCardImage without allocating any Gesture.Pan/Tap or Reanimated shared values.
 */
export function CardImageSwiper({
  images,
  imageCount,
  hideImageCountBadge = false,
  cardWidth,
  imageHeight,
  fullWidth,
  disableImageSwipe = false,
  invertedGesture,
  onPress,
  onActiveIndexChange,
  style,
  shade,
  dotsBottom,
  hiddenFromAccessibility,
}: CardImageSwiperProps) {
  const swipeCount = images.length
  const resolvedBadgeCount = resolveImageBadgeCount(images, imageCount, hideImageCountBadge)

  const containerHeightStyle = useMemo<ViewStyle>(() => {
    if (imageHeight) return { height: imageHeight, aspectRatio: undefined }
    if (fullWidth) return { height: CardSystem.fullWidthHeight, aspectRatio: undefined }
    return { height: CardSystem.aspectRatioHeight, aspectRatio: undefined }
  }, [imageHeight, fullWidth])

  // Case 1: Swipe disabled, single image, or container width not yet measured
  if (disableImageSwipe || swipeCount <= 1 || cardWidth <= 0) {
    return (
      <StaticCardImage
        primaryUri={images[0]}
        badgeCount={resolvedBadgeCount}
        disableImageSwipe={disableImageSwipe}
        containerHeightStyle={containerHeightStyle}
        onPress={onPress}
        style={style}
        shade={shade}
        hiddenFromAccessibility={hiddenFromAccessibility}
      />
    )
  }

  // Case 2: Multi-image swipeable with Gesture.Pan() and Reanimated
  return (
    <SwipeableCardImages
      images={images}
      count={swipeCount}
      badgeCount={resolvedBadgeCount}
      cardWidth={cardWidth}
      containerHeightStyle={containerHeightStyle}
      invertedGesture={invertedGesture}
      onPress={onPress}
      onActiveIndexChange={onActiveIndexChange}
      style={style}
      shade={shade}
      dotsBottom={dotsBottom}
      hiddenFromAccessibility={hiddenFromAccessibility}
    />
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Colors.slateSubtleBg,
  },
  track: {
    ...StyleSheet.absoluteFill,
  },
  imageSlide: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    height: '100%',
  },
  imageFill: {
    width: '100%',
    height: '100%',
  },
  dotsWrapper: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.whiteAlpha50,
  },
  activeDot: {
    backgroundColor: Colors.surface,
    width: 14,
  },
  imageCountBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    zIndex: 5,
    backgroundColor: Colors.scrimDark65,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  imageCountText: {
    color: Colors.white,
    fontSize: 11,
    fontFamily: 'Almarai_700Bold',
    lineHeight: 16,
  },
})
