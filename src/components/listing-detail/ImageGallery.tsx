import React, { useMemo, useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Radius } from '../../constants/radius'
import { physicalRightStyle, physicalRowDirection } from '../../utils/physicalDirection'
import { useGestureSwiper } from '../../hooks/useGestureSwiper'
import type { GalleryImage } from '../../types/carDetailViewModel.types'
import { Typography } from '../../constants/typography'

export type GalleryCategory =
  | 'cars'
  | 'buses'
  | 'equipment'
  | 'operators'
  | 'parts'
  | 'services'

export const GALLERY_CATEGORY_ICONS: Record<GalleryCategory, keyof typeof Ionicons.glyphMap> = {
  cars: 'car-sport-outline',
  buses: 'bus-outline',
  equipment: 'construct-outline',
  operators: 'person-circle-outline',
  parts: 'hardware-chip-outline',
  services: 'build-outline',
}

export interface ImageGalleryProps {
  images: GalleryImage[]
  index: number
  onIndexChange: (i: number) => void
  onPressImage: (i: number) => void
  aspectRatio?: number
  category?: GalleryCategory
  fallbackIcon?: keyof typeof Ionicons.glyphMap
  compactEmptyState?: boolean
}

/** An advert with no photos: an icon over one line of text, not the tall box of a photo. */
export const COMPACT_EMPTY_GALLERY_HEIGHT =
  Spacing.space4 + 32 + Spacing.space2 + Typography.label.regular.lineHeight + Spacing.space4

/**
 * ImageGallery
 * High-performance image swiper for listing detail image showcase.
 * - Supports category-aware empty state and graceful image error fallback.
 * - Uses the repository's standard useGestureSwiper and physicalRightStyle.
 * - Provides real physical touch tracking with continuous multi-image sliding track.
 * - Displays active dot indicators and current image counter.
 * - Composes pan and tap gestures seamlessly so tapping opens fullscreen viewer.
 */
export function ImageGallery({
  images,
  index,
  onIndexChange,
  onPressImage,
  aspectRatio = 16 / 11,
  category,
  fallbackIcon,
  compactEmptyState = false,
}: ImageGalleryProps) {
  const { width: windowWidth } = useWindowDimensions()
  const count = images.length
  const galleryWidth = windowWidth

  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({})

  useEffect(() => {
    setFailedIndices({})
  }, [images])

  const resolvedFallbackIcon =
    fallbackIcon ||
    (category && GALLERY_CATEGORY_ICONS[category]) ||
    'car-sport-outline'

  const { panGesture, animatedTrackStyle, activeIndex } = useGestureSwiper({
    count,
    step: galleryWidth,
    initialIndex: index,
    onActiveIndexChange: onIndexChange,
    paging: true,
    trackPendingIndex: true,
  })

  // Tap gesture composed with pan gesture
  const tapGesture = useMemo(() => {
    return Gesture.Tap()
      .maxDuration(250)
      .runOnJS(true)
      .onEnd(() => {
        onPressImage(activeIndex)
      })
  }, [onPressImage, activeIndex])

  const composedGesture = useMemo(() => {
    return Gesture.Exclusive(panGesture, tapGesture)
  }, [panGesture, tapGesture])

  if (count === 0) {
    if (compactEmptyState) {
      return (
        <View
          style={[s.container, s.compactEmptyContainer]}
          testID="gallery-empty-placeholder"
        >
          <Ionicons
            name={resolvedFallbackIcon}
            size={32}
            color={Colors.borderStrong}
            testID="gallery-empty-icon"
          />
          <Text style={s.compactPlaceholderText}>لا توجد صور متاحة لهذا الإعلان</Text>
        </View>
      )
    }

    return (
      <View
        style={[s.container, { aspectRatio }, s.placeholderContainer]}
        testID="gallery-empty-placeholder"
      >
        <Ionicons
          name={resolvedFallbackIcon}
          size={64}
          color={Colors.borderStrong}
          testID="gallery-empty-icon"
        />
        <Text style={s.placeholderText}>لا توجد صور متاحة لهذا الإعلان</Text>
      </View>
    )
  }

  const handleImageError = (i: number) => {
    setFailedIndices((prev) => (prev[i] ? prev : { ...prev, [i]: true }))
  }

  return (
    <View style={[s.container, { aspectRatio }]} testID="image-gallery">
      <GestureDetector gesture={composedGesture}>
        <View style={s.trackContainer}>
          <Animated.View style={[s.track, animatedTrackStyle]}>
            {images.map((img, i) => {
              const isNearby = Math.abs(i - activeIndex) <= 1
              const hasError = Boolean(failedIndices[i])

              return (
                <View
                  key={img.id || i}
                  style={[
                    s.imageSlide,
                    {
                      width: galleryWidth,
                      ...physicalRightStyle(i * galleryWidth),
                    },
                  ]}
                >
                  {hasError ? (
                    <View
                      style={[s.image, s.placeholderContainer]}
                      testID={`gallery-image-fallback-${i}`}
                    >
                      <Ionicons
                        name={resolvedFallbackIcon}
                        size={56}
                        color={Colors.borderStrong}
                        testID={`gallery-image-fallback-icon-${i}`}
                      />
                      <Text style={s.placeholderSubtext}>تعذر تحميل الصورة</Text>
                    </View>
                  ) : isNearby ? (
                    <Image
                      source={{ uri: img.url }}
                      style={s.image}
                      contentFit="cover"
                      transition={150}
                      cachePolicy="memory-disk"
                      accessibilityLabel={`صورة ${i + 1} من ${count}`}
                      onError={() => handleImageError(i)}
                      testID={`gallery-image-${i}`}
                    />
                  ) : (
                    <View style={[s.image, s.imagePlaceholder]} />
                  )}
                </View>
              )
            })}
          </Animated.View>
        </View>
      </GestureDetector>

      {/* Counter Badge */}
      <View style={s.counterBadge} pointerEvents="none">
        <Ionicons name="images-outline" size={13} color={Colors.white} />
        <Text style={s.counterText}>
          {activeIndex + 1} / {count}
        </Text>
      </View>

      {/* Dots Indicator */}
      {count > 1 ? (
        <View
          style={[s.dotsContainer, { flexDirection: physicalRowDirection() }]}
          pointerEvents="none"
        >
          {images.map((_, i) => (
            <View
              key={i}
              style={[
                s.dot,
                i === activeIndex ? s.dotActive : s.dotInactive,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: Colors.inputBg,
    position: 'relative',
    overflow: 'hidden',
  },
  trackContainer: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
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
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    backgroundColor: Colors.inputBg,
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.page,
  },
  compactEmptyContainer: {
    height: COMPACT_EMPTY_GALLERY_HEIGHT,
    paddingTop: Spacing.space4,
    paddingBottom: Spacing.space4,
    paddingHorizontal: Spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.page,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.space2,
  },
  compactPlaceholderText: {
    ...Typography.label.regular,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  placeholderText: {
    ...Typography.body.regular,
    color: Colors.textMuted,
    marginTop: Spacing.space2,
  },
  placeholderSubtext: {
    ...Typography.small.regular,
    color: Colors.textMuted,
    marginTop: Spacing.space2,
  },
  counterBadge: {
    position: 'absolute',
    bottom: Spacing.space3,
    left: Spacing.space4,
    backgroundColor: Colors.scrimDark65,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 4,
  },
  counterText: {
    ...Typography.tiny.bold,
    color: Colors.white,
  },
  dotsContainer: {
    position: 'absolute',
    bottom: Spacing.space3,
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: Colors.scrimDark35,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 5,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  dotActive: {
    width: 14,
    backgroundColor: Colors.white,
  },
  dotInactive: {
    width: 5,
    backgroundColor: Colors.whiteAlpha50,
  },
})
