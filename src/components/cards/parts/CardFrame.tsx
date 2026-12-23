import React from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import type { CardSize } from '../cardSize'
import { featuredCardLayout } from '../featuredCardLayout'
import { largeCardLayout } from '../largeCardLayout'
import { rowCardLayout } from '../rowCardLayout'
import { smallCardLayout } from '../smallCardLayout'
import { EdgeLight, FeaturedEdge } from './FeaturedEdge'

const BOXES = { large: largeCardLayout.card, row: rowCardLayout.card, small: smallCardLayout.card } as const

interface CardFrameProps {
  size: CardSize
  isQuickPick: boolean
  /** How the card answers the finger. */
  pressStyle: AnimatedStyle<ViewStyle>
  children: React.ReactNode
}

/** The card's own box: white with a thin edge, or a thin coloured edge, which glows and has a light going round it on a quick pick. */
export function CardFrame({ size, isQuickPick, pressStyle, children }: CardFrameProps) {
  if (size !== 'featured') {
    return <Animated.View testID="listing-card" style={[BOXES[size], pressStyle]}>{children}</Animated.View>
  }
  return (
    <Animated.View testID="listing-card" style={[featuredCardLayout.frame, isQuickPick && featuredCardLayout.glow, pressStyle]}>
      <FeaturedEdge>{isQuickPick && <EdgeLight />}</FeaturedEdge>
      <View style={featuredCardLayout.card}>{children}</View>
    </Animated.View>
  )
}
