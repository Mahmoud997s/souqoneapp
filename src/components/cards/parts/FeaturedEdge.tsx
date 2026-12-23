import React, { createContext, useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { featuredCardLayout } from '../featuredCardLayout'

/**
 * How far the light on the edges of the quick picks has turned, 1 for a whole turn. The page that
 * shows them moves it, once for all of its cards. Without it the light stands still.
 */
export const FeaturedEdgeTurnContext = createContext<SharedValue<number> | null>(null)

/** Clear at both sides, so the light grows out of the edge's own colour. */
const LIGHT = [Colors.primaryClear, Colors.cardFeaturedEdgeEnd, Colors.primaryClear] as const
/** Where the light stands before it turns: the card's lower left corner, as drawn. */
const REST_DEGREES = 45
/** From the card's middle to past its corners, with the largest text too. */
const REACH = 210
/** The light's own width, with the soft sides. */
const LIGHT_WIDTH = 240

/** The coloured edge, under the white card: only its rim shows, with whatever stands in it. */
export function FeaturedEdge({ children }: { children?: React.ReactNode }) {
  return (
    <View testID="card-featured-edge" pointerEvents="none" style={[StyleSheet.absoluteFill, featuredCardLayout.edge]}>
      {children}
    </View>
  )
}

/** The light that goes round a quick pick's edge: a clock's hand from the card's middle, seen only where it passes the edge. */
export function EdgeLight() {
  const turn = useContext(FeaturedEdgeTurnContext)
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${REST_DEGREES + (turn?.value ?? 0) * 360}deg` }] }))
  return (
    <Animated.View testID="card-featured-edge-light" style={[s.clock, turned]}>
      <LinearGradient colors={LIGHT} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.hand} />
    </Animated.View>
  )
}

const s = StyleSheet.create({
  /** Its middle is the card's, and it turns about it. */
  clock: {
    position: 'absolute',
    top: '50%',
    start: '50%',
    width: LIGHT_WIDTH,
    height: REACH * 2,
    marginTop: -REACH,
    marginStart: -LIGHT_WIDTH / 2,
  },
  hand: {
    position: 'absolute',
    bottom: 0,
    width: LIGHT_WIDTH,
    height: REACH,
  },
})
