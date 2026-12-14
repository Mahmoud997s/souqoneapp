import React from 'react'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { SolidChrome, TopBarTokens } from '../../constants/topBarTokens'

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style']

export interface ChromeBackdropProps {
  /** Height the backdrop is laid out at: the tallest the bar it backs ever gets. */
  height: number
  /** The caller's slide (a translateY from `revealTop`), so it shortens without a new layout. */
  style?: AnimatedViewStyle
  testID?: string
  children?: React.ReactNode
}

/**
 * The solid header background: white, a line and a light shadow under it. It is
 * laid out once at its tallest and slides up to show a shorter header. Being
 * opaque, its shadow follows a path the system works out once, and it takes the
 * touches on the header's empty parts like the old glass did.
 */
export function ChromeBackdrop({ height, style, testID, children }: ChromeBackdropProps) {
  return (
    <Animated.View testID={testID} style={[s.backdrop, { height }, style]}>
      {children}
    </Animated.View>
  )
}

const s = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    backgroundColor: SolidChrome.background,
    borderBottomWidth: SolidChrome.borderWidth,
    borderBottomColor: SolidChrome.border,
    ...TopBarTokens.shadow,
  },
})

