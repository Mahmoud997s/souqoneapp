import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'
import { gradientPoints } from '../../../utils/gradientPoints'
import type { CardSize } from '../cardSize'
import { FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT, featuredCardLayout } from '../featuredCardLayout'
import { largeCardLayout } from '../largeCardLayout'
import { rowCardLayout } from '../rowCardLayout'
import { smallCardLayout } from '../smallCardLayout'

const EDGE_COLORS = [Colors.primary, Colors.homeSky, Colors.cardFeaturedEdgeEnd] as const
const EDGE_STOPS = [0, 0.55, 1] as const
/** The words under a quick pick's photo, and its edge. */
const FEATURED_REST = 113
const EDGE = gradientPoints(200, FEATURED_CARD_WIDTH, FEATURED_PHOTO_HEIGHT + FEATURED_REST)

const BOXES = { large: largeCardLayout.card, row: rowCardLayout.card, small: smallCardLayout.card } as const

interface CardFrameProps {
  size: CardSize
  /** How the card answers the finger. */
  pressStyle: AnimatedStyle<ViewStyle>
  children: React.ReactNode
}

/** The card's own box: white with a thin edge, or a quick pick's coloured edge that glows. */
export function CardFrame({ size, pressStyle, children }: CardFrameProps) {
  if (size !== 'featured') {
    return <Animated.View testID="listing-card" style={[BOXES[size], pressStyle]}>{children}</Animated.View>
  }
  return (
    <Animated.View testID="listing-card" style={[featuredCardLayout.frame, pressStyle]}>
      <LinearGradient
        testID="card-featured-edge"
        pointerEvents="none"
        colors={EDGE_COLORS}
        locations={EDGE_STOPS}
        start={EDGE.start}
        end={EDGE.end}
        style={[StyleSheet.absoluteFill, featuredCardLayout.edge]}
      />
      <View style={featuredCardLayout.card}>{children}</View>
    </Animated.View>
  )
}
