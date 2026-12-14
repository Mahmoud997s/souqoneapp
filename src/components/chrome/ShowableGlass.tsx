import React, { useEffect, useMemo } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { Colors } from '../../constants/colors'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import type { GlassEffectStyleConfig } from '../navigation/glassCapability'
import { GlassSurface, useGlassSupport } from '../navigation/glassSupport'
import { useGroupGlass } from './SharedGlass'

type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style']

/** How long a glass shape takes to appear or go away (ms). */
export const GLASS_SWAP_MS = 180

export interface ShowableGlassProps {
  /** Whether the glass is on. Flip it only when it changes, never on every frame. */
  shown: boolean
  radius: number
  /** The wash over the blur on devices without liquid glass. */
  washColor: string
  /** An opaque color under the glass, so it reads the same over any page. */
  backing?: string
  /** The glass's thin outline; on by default. */
  line?: boolean
  /** Transform only (moving or stretching the shape); never opacity, which breaks liquid glass. */
  style?: AnimatedViewStyle
  testID?: string
}

/**
 * The app glass, laid out once, that can be turned on and off.
 *
 * Liquid glass must never sit under an opacity below 1: UIKit skips the effect, and the
 * native view then polls every frame until it is visible again. So on liquid glass the
 * effect itself is turned on and off by UIKit's own animation (style 'none'); only the
 * backing fades. Without liquid glass the blur and its backing fade together.
 * Inside a SharedGlassGroup it uses the group's one effect: the native container's
 * single pass, or the group's one blur with only this shape's wash drawn here.
 */
export function ShowableGlass({ shown, radius, washColor, backing, line = true, style, testID }: ShowableGlassProps) {
  const group = useGroupGlass()
  const appGlass = useGlassSupport()
  const support = group ?? appGlass
  const liquid = support.kind === 'liquid'
  const washOnly = group !== null && !liquid
  const on = useSharedValue(shown ? 1 : 0)
  useEffect(() => {
    on.value = withTiming(shown ? 1 : 0, { duration: GLASS_SWAP_MS })
  }, [on, shown])
  const fade = useAnimatedStyle(() => ({ opacity: on.value }))
  const effect = useMemo<GlassEffectStyleConfig>(
    () => ({ style: shown ? 'regular' : 'none', animate: true, animationDuration: GLASS_SWAP_MS / 1000 }),
    [shown],
  )

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]} testID={testID}>
      {backing ? (
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: backing, borderRadius: radius }, fade]} />
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, liquid ? null : fade]}>
        {washOnly ? (
          <Animated.View
            testID={testID ? `${testID}-wash` : undefined}
            style={[s.wash, { backgroundColor: washColor, borderRadius: radius }, line ? null : s.noWidth]}
          />
        ) : (
          <GlassSurface
            testID={testID ? `${testID}-glass` : undefined}
            borderRadius={radius}
            washColor={washColor}
            noBorder={!line}
            support={support}
            glassEffectStyle={liquid ? effect : undefined}
            style={liquid && !shown ? s.noLine : undefined}
          />
        )}
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  noLine: { borderColor: Colors.transparent },
  wash: {
    ...StyleSheet.absoluteFill,
    borderWidth: BottomBarTokens.borderWidth,
    borderColor: BottomBarTokens.borderColor,
  },
  noWidth: { borderWidth: 0 },
})
