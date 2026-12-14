import React, { createContext, forwardRef, useCallback, useContext, useLayoutEffect } from 'react'
import { StyleSheet, View, type LayoutChangeEvent, type ViewProps } from 'react-native'
import Animated, {
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated'

/**
 * Card photo parallax (smart home plan 6.6): the photo moves a little inside the
 * card's frame as the list scrolls, up to PARALLAX_TRAVEL px in all. A list turns
 * it on by providing its scroll; outside such a list a card photo stays still.
 */
export const PARALLAX_TRAVEL = 12
const HALF_TRAVEL = PARALLAX_TRAVEL / 2

export interface CardImageParallaxValue {
  /** The list's vertical scroll, read on the UI thread. */
  scrollY: SharedValue<number>
  /** Height of the screen area the list shows, so a photo at its middle sits centred. */
  viewportHeight: number
  /** Read once by the list: with reduced motion the photos stay still and nothing pops. */
  reduceMotion: boolean
  /**
   * Bumped by the list when something above the cards changes size (its header),
   * which moves every card on screen without moving them inside the list.
   */
  layoutVersion?: SharedValue<number>
}

const CardImageParallaxContext = createContext<CardImageParallaxValue | null>(null)

export const CardImageParallaxProvider = CardImageParallaxContext.Provider

/**
 * Whether the card is inside a list that turned card motion on (the smart home feed). Card
 * touches that belong to that motion, like the heart pop, check it so the same
 * cards elsewhere in the app keep their current behaviour.
 */
export function useCardMotionList(): { inList: boolean; reduceMotion: boolean } {
  const parallax = useContext(CardImageParallaxContext)
  return { inList: parallax !== null, reduceMotion: Boolean(parallax?.reduceMotion) }
}

/**
 * Holds a card photo that fills its frame. In a list that provides its scroll,
 * the photo is drawn PARALLAX_TRAVEL px taller and slides with the scroll; the
 * frame must clip (the cards' photo frames do). With reduced motion it stays still.
 */
export function ParallaxImageLayer({ children }: { children: React.ReactNode }) {
  const parallax = useContext(CardImageParallaxContext)
  if (!parallax || parallax.reduceMotion) {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {children}
      </View>
    )
  }
  return <MovingLayer parallax={parallax}>{children}</MovingLayer>
}

/**
 * Bumped each time a list cell is laid out again (moved by the list or reused for
 * another item), so the photos inside it take one new measure.
 */
const ParallaxCellContext = createContext<SharedValue<number> | null>(null)

/**
 * A list cell for lists that provide card motion (FlashList's CellRendererComponent).
 * It draws the same View the list would, and tells the photos inside when the
 * cell moved, so they measure once then instead of on every frame.
 */
export const ParallaxListCell = forwardRef<View, ViewProps>(function ParallaxListCell({ onLayout, ...rest }, ref) {
  const version = useSharedValue(0)
  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onLayout?.(e)
      version.value = version.value + 1
    },
    [onLayout, version],
  )
  return (
    <ParallaxCellContext.Provider value={version}>
      <View ref={ref} {...rest} onLayout={handleLayout} />
    </ParallaxCellContext.Provider>
  )
})

/**
 * How far the photo moves for a frame whose centre is at `centrePageY` on screen:
 * none at the middle of the screen, up to HALF_TRAVEL px either way at its edges.
 */
export function parallaxShift(centrePageY: number, viewportHeight: number): number {
  'worklet'
  if (viewportHeight <= 0) return 0
  const half = viewportHeight / 2
  const fromCentre = (centrePageY - half) / half
  const t = fromCentre < -1 ? -1 : fromCentre > 1 ? 1 : fromCentre
  return -t * HALF_TRAVEL
}

/** Where the photo frame was found: its centre at scroll 0 and the layouts it was found in. */
interface FrameAnchor {
  centreAtTop: number
  cell: number
  list: number
}

const STALE_ANCHOR: FrameAnchor = { centreAtTop: NaN, cell: -1, list: -1 }

function MovingLayer({ parallax, children }: { parallax: CardImageParallaxValue; children: React.ReactNode }) {
  // The still frame is measured, not the moving layer, so the move never feeds back.
  const frameRef = useAnimatedRef<Animated.View>()
  const { scrollY, viewportHeight } = parallax
  const noVersion = useSharedValue(0)
  const cellVersion = useContext(ParallaxCellContext) ?? noVersion
  const listVersion = parallax.layoutVersion ?? noVersion
  // The frame is measured once per layout, not per frame: on screen it then sits at
  // centreAtTop - scroll until the cell or the list lays it out again.
  const anchor = useSharedValue<FrameAnchor>(STALE_ANCHOR)
  // New content in the frame (a reused cell showing another card): measure again.
  useLayoutEffect(() => {
    anchor.value = STALE_ANCHOR
  })
  const onFrameLayout = useCallback(() => {
    anchor.value = STALE_ANCHOR
  }, [anchor])
  const moving = useAnimatedStyle(() => {
    const y = scrollY.value
    if (viewportHeight <= 0) return { transform: [{ translateY: 0 }] }
    let a = anchor.value
    if (Number.isNaN(a.centreAtTop) || a.cell !== cellVersion.value || a.list !== listVersion.value) {
      const frame = measure(frameRef)
      if (!frame) return { transform: [{ translateY: 0 }] }
      a = { centreAtTop: frame.pageY + frame.height / 2 + y, cell: cellVersion.value, list: listVersion.value }
      anchor.value = a
    }
    return { transform: [{ translateY: parallaxShift(a.centreAtTop - y, viewportHeight) }] }
  })
  return (
    <Animated.View ref={frameRef} style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onFrameLayout}>
      <Animated.View style={[s.moving, moving]} testID="card-image-parallax">
        {children}
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  moving: { position: 'absolute', top: -HALF_TRAVEL, bottom: -HALF_TRAVEL, left: 0, right: 0 },
})
