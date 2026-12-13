import React, { createContext, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { measure, useAnimatedRef, useAnimatedStyle, type SharedValue } from 'react-native-reanimated'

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

function MovingLayer({ parallax, children }: { parallax: CardImageParallaxValue; children: React.ReactNode }) {
  // The still frame is measured, not the moving layer, so the move never feeds back.
  const frameRef = useAnimatedRef<Animated.View>()
  const { scrollY, viewportHeight } = parallax
  const moving = useAnimatedStyle(() => {
    // Read the scroll so the offset follows it frame by frame.
    scrollY.value
    const frame = measure(frameRef)
    if (!frame || viewportHeight <= 0) return { transform: [{ translateY: 0 }] }
    const half = viewportHeight / 2
    const fromCentre = (frame.pageY + frame.height / 2 - half) / half
    const t = fromCentre < -1 ? -1 : fromCentre > 1 ? 1 : fromCentre
    return { transform: [{ translateY: -t * HALF_TRAVEL }] }
  })
  return (
    <Animated.View ref={frameRef} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[s.moving, moving]} testID="card-image-parallax">
        {children}
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  moving: { position: 'absolute', top: -HALF_TRAVEL, bottom: -HALF_TRAVEL, left: 0, right: 0 },
})
