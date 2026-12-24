import { useState, useCallback, useMemo } from 'react'
import { Gesture } from 'react-native-gesture-handler'
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  cancelAnimation,
} from 'react-native-reanimated'
import { getGestureDirectionMultiplier } from '../utils/physicalDirection'

export interface UseGestureSwiperOptions {
  /** Total number of items/pages to swipe through */
  count: number
  /** Step distance in pixels for each snap point (cardWidth + gap, or cardWidth) */
  step: number
  /** Optional initial active index (default: 0) */
  initialIndex?: number
  /**
   * Optional manual override for gesture direction inversion.
   * When omitted (default), direction is automatically computed via getGestureDirectionMultiplier().
   */
  invertedGesture?: boolean
  /** Callback fired when snap animation completes with the new index */
  onActiveIndexChange?: (index: number) => void
  /** Sensitivity threshold for velocity flicks in px/s (default: 150) */
  velocityThreshold?: number
  /** Resistance factor when dragging past bounds (default: 0.25) */
  rubberBandFactor?: number
  /**
   * Minimum displacement ratio (0-1) of card step required to trigger an intentional advance without flick velocity (default: 0.20)
   */
  dragThresholdRatio?: number
  /**
   * Whether to strictly enforce paging by 1 item at a time (default: false).
   * When true (ImageGallery), each swipe advances at most 1 card/image.
   * When false (e.g. HorizontalScrollCard), allows multi-card fluid momentum scrolling based on velocity.
   */
  paging?: boolean
  /**
   * Momentum projection factor in seconds used to project fling landing position (default: 0.22s).
   * Higher values produce longer glides.
   */
  momentumFactor?: number
  /**
   * Maximum number of cards that can be traversed in a single swipe when paging is false (default: 5).
   */
  maxScrollCards?: number
  /** Keep the logical target index in sync while a snap animation is running (default: false). */
  trackPendingIndex?: boolean
}

const SNAP_SPRING = { damping: 26, stiffness: 150, mass: 0.8, overshootClamping: false } as const

/**
 * useGestureSwiper
 *
 * Shared hook extracting the zero-RTL-dependent gesture and Reanimated physics engine
 * used by HorizontalScrollCard and ImageGallery.
 *
 * Features:
 * - Direct 1:1 physical touch tracking via getGestureDirectionMultiplier()
 * - Fail-safe offset boundaries for vertical scrolling (failOffsetY)
 * - Soft rubber-band resistance when pulling past index 0 or index (count - 1)
 * - Velocity-based flick recognition & fluid momentum projection
 * - Intent-based threshold (20% step displacement) preventing unnatural snap-backs
 * - Smooth spring physics with velocity preservation for liquid 60fps animations
 */
export function useGestureSwiper({
  count,
  step,
  initialIndex = 0,
  invertedGesture,
  onActiveIndexChange,
  velocityThreshold = 150,
  rubberBandFactor = 0.25,
  dragThresholdRatio = 0.2,
  paging = false,
  momentumFactor = 0.22,
  maxScrollCards = 5,
  trackPendingIndex = false,
}: UseGestureSwiperOptions) {
  const [activeIndex, setActiveIndex] = useState(initialIndex)

  const directionMultiplier =
    invertedGesture !== undefined
      ? invertedGesture
        ? -1
        : 1
      : getGestureDirectionMultiplier()

  const maxTranslateX = Math.max(0, (count - 1) * step)

  // Reanimated shared values
  const translateX = useSharedValue(initialIndex * step)
  const startX = useSharedValue(initialIndex * step)
  const currentIndex = useSharedValue(initialIndex)
  const lastPublishedIndex = useSharedValue(initialIndex)

  const handleSnapComplete = useCallback(
    (newIndex: number) => {
      setActiveIndex(newIndex)
      onActiveIndexChange?.(newIndex)
    },
    [onActiveIndexChange]
  )

  const handleLiveIndexChange = useCallback(
    (liveIndex: number) => {
      setActiveIndex(liveIndex)
    },
    []
  )

  const panGesture = useMemo(() => {
    return Gesture.Pan()
      .activeOffsetX([-5, 5])   // Immediate 1:1 touch response while preserving taps
      .failOffsetY([-15, 15])   // Fail quickly on vertical scrolls so screen ScrollView works smoothly
      .onStart(() => {
        cancelAnimation(translateX)
        startX.value = translateX.value
      })
      .onUpdate((event) => {
        if (count <= 1 || step <= 0) return

        const dx = event.translationX * directionMultiplier
        const rawX = startX.value + dx

        if (rawX < 0) {
          // Soft resistance when pulling past Item 0
          translateX.value = rawX * rubberBandFactor
        } else if (rawX > maxTranslateX) {
          // Soft resistance when pulling past the last item
          const over = rawX - maxTranslateX
          translateX.value = maxTranslateX + over * rubberBandFactor
        } else {
          translateX.value = rawX
        }

        // Live dot update: derive nearest integer index while dragging
        const clampedPos = Math.max(0, Math.min(maxTranslateX, rawX))
        const nearestIndex = Math.round(clampedPos / step)
        if (nearestIndex !== lastPublishedIndex.value) {
          lastPublishedIndex.value = nearestIndex
          runOnJS(handleLiveIndexChange)(nearestIndex)
        }
      })
      .onEnd((event) => {
        if (count <= 1 || step <= 0) {
          lastPublishedIndex.value = 0
          runOnJS(handleLiveIndexChange)(0)
          translateX.value = withSpring(0, { damping: 26, stiffness: 150 })
          return
        }

        const vx = event.velocityX * directionMultiplier
        const currentPos = translateX.value
        const deltaX = currentPos - startX.value
        const rawIndex = step > 0 ? currentPos / step : 0
        const deltaRatio = step > 0 ? Math.abs(deltaX) / step : 0
        let targetIndex = Math.round(rawIndex)

        if (paging) {
          // Strictly 1 card/page at a time (ImageGallery)
          if (Math.abs(vx) > velocityThreshold) {
            if (vx > 0) {
              targetIndex = currentIndex.value + 1
            } else {
              targetIndex = currentIndex.value - 1
            }
          } else {
            // Gentle drag without high velocity: advance if user dragged past intent threshold
            if (deltaRatio >= dragThresholdRatio) {
              targetIndex = deltaX > 0 ? currentIndex.value + 1 : currentIndex.value - 1
            } else {
              targetIndex = currentIndex.value
            }
          }
        } else {
          // Fluid momentum scrolling for multi-card lists (HorizontalScrollCard)
          if (Math.abs(vx) > velocityThreshold) {
            // Projected landing position with natural velocity momentum
            const projectedDistance = vx * momentumFactor
            const projectedPos = currentPos + projectedDistance
            const projectedIndex = Math.round(projectedPos / step)

            // Ensure a deliberate flick advances at least 1 card in flick direction
            if (vx > 0 && projectedIndex <= currentIndex.value && currentIndex.value < count - 1) {
              targetIndex = currentIndex.value + 1
            } else if (vx < 0 && projectedIndex >= currentIndex.value && currentIndex.value > 0) {
              targetIndex = currentIndex.value - 1
            } else {
              targetIndex = projectedIndex
            }

            // Cap the maximum cards traversed in one swipe to keep control
            const delta = targetIndex - currentIndex.value
            if (Math.abs(delta) > maxScrollCards) {
              targetIndex = currentIndex.value + Math.sign(delta) * maxScrollCards
            }
          } else {
            // Gentle drag without high velocity flick: check intent threshold
            if (deltaRatio >= dragThresholdRatio) {
              if (deltaX > 0) {
                targetIndex = Math.max(currentIndex.value + 1, Math.round(rawIndex))
              } else {
                targetIndex = Math.min(currentIndex.value - 1, Math.round(rawIndex))
              }
            } else {
              // Minor drag under threshold: stay at original index
              targetIndex = currentIndex.value
            }
          }
        }

        // Clamp to valid range [0, count - 1]
        targetIndex = Math.max(0, Math.min(count - 1, targetIndex))

        // Live dot update: publish target index immediately at onEnd
        if (targetIndex !== lastPublishedIndex.value) {
          lastPublishedIndex.value = targetIndex
          runOnJS(handleLiveIndexChange)(targetIndex)
        }

        const targetX = targetIndex * step
        // Let opted-in car lists continue from the target of an interrupted snap.
        if (trackPendingIndex) {
          currentIndex.value = targetIndex
        }
        translateX.value = withSpring(
          targetX,
          { ...SNAP_SPRING, velocity: vx },
          (finished) => {
            if (finished) {
              currentIndex.value = targetIndex
              lastPublishedIndex.value = targetIndex
              runOnJS(handleSnapComplete)(targetIndex)
            }
          }
        )
      })
  }, [
    count,
    step,
    maxTranslateX,
    directionMultiplier,
    handleSnapComplete,
    velocityThreshold,
    rubberBandFactor,
    dragThresholdRatio,
    paging,
    momentumFactor,
    maxScrollCards,
    trackPendingIndex,
  ])

  /** Goes to a card without a drag, for a button that moves through them. */
  const snapTo = useCallback(
    (index: number) => {
      const target = Math.max(0, Math.min(count - 1, index))
      currentIndex.value = target
      lastPublishedIndex.value = target
      translateX.value = withSpring(target * step, SNAP_SPRING)
      handleSnapComplete(target)
    },
    [count, step, handleSnapComplete, currentIndex, lastPublishedIndex, translateX]
  )

  const animatedTrackStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: translateX.value }],
    }
  })

  return {
    panGesture,
    animatedTrackStyle,
    translateX,
    activeIndex,
    setActiveIndex,
    directionMultiplier,
    snapTo,
  }
}
