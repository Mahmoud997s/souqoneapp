import React from 'react'
import { StyleSheet } from 'react-native'
import Animated, { Easing, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { HOME } from '../../homeTokens'

/** Far enough up to take the bar's shadow with it. */
const AWAY = -HOME.stickyBar.height * 1.15
const SLIDE = { duration: HOME.stickyBar.slideMs, easing: Easing.bezier(0.22, 1, 0.36, 1) }
const FADE = { duration: HOME.stickyBar.fadeMs }

export interface StickyBarProps {
  isShown: SharedValue<boolean>
}

/**
 * A bar in the page's colour that slides down from its top edge. It is solid, so the page passing under it
 * never shows through its words. With reduced motion it is simply there.
 */
export function StickyBar({ isShown, testID, children }: React.PropsWithChildren<StickyBarProps & { testID: string }>) {
  const style = useAnimatedStyle(() => ({
    opacity: withTiming(isShown.value ? 1 : 0, FADE),
    transform: [{ translateY: withTiming(isShown.value ? 0 : AWAY, SLIDE) }],
    pointerEvents: isShown.value ? 'auto' : 'none',
  }))
  return (
    <Animated.View style={[s.bar, style]} testID={testID}>
      {children}
    </Animated.View>
  )
}

const s = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    height: HOME.stickyBar.height,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.homePage,
    ...createShadow({ color: Colors.slateHeading, offsetY: 4, opacity: 0.06, radius: 6, elevation: 3 }),
  },
})
