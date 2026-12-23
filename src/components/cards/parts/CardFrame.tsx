import React from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import type { CardSize } from '../cardSize'
import { featuredCardLayout } from '../featuredCardLayout'
import { largeCardLayout } from '../largeCardLayout'
import { rowCardLayout } from '../rowCardLayout'
import { smallCardLayout } from '../smallCardLayout'
import { FeaturedEdge } from './FeaturedEdge'

const BOXES = { large: largeCardLayout.card, row: rowCardLayout.card, small: smallCardLayout.card } as const

interface CardFrameProps {
  size: CardSize
  /** How the card answers the finger. */
  pressStyle: AnimatedStyle<ViewStyle>
  children: React.ReactNode
}

/** The card's own box: white with a thin edge, or a quick pick's coloured edge with a light that goes round it. */
export function CardFrame({ size, pressStyle, children }: CardFrameProps) {
  if (size !== 'featured') {
    return <Animated.View testID="listing-card" style={[BOXES[size], pressStyle]}>{children}</Animated.View>
  }
  return (
    <Animated.View testID="listing-card" style={[featuredCardLayout.frame, pressStyle]}>
      <FeaturedEdge />
      <View style={featuredCardLayout.card}>{children}</View>
    </Animated.View>
  )
}
