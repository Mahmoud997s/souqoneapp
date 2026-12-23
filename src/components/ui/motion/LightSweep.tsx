import React from 'react'
import { StyleSheet, type ColorValue } from 'react-native'
import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient'
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated'

/** A light as it is drawn, laid over the whole box it crosses. */
export interface Light {
  colors: readonly [ColorValue, ColorValue, ...ColorValue[]]
  stops: readonly [number, number, ...number[]]
  start: LinearGradientPoint
  end: LinearGradientPoint
}

interface LightSweepProps {
  light: Light
  /** 0 before the light comes in on one side of the box, 1 once it has left on the other. */
  progress: SharedValue<number>
  /** The side of the screen it goes to, the same in both languages. */
  towards: 'left' | 'right'
  /** Of the box. The box, or one round it, has to clip what is outside it. */
  width: number
  testID: string
}

/** One light that crosses the box it is in. It lets touches through. */
export function LightSweep({ light, progress, towards, width, testID }: LightSweepProps) {
  const from = towards === 'left' ? width : -width
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: from * (1 - 2 * progress.value) }] }))
  return (
    <Animated.View testID={testID} pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient
        colors={light.colors}
        locations={light.stops}
        start={light.start}
        end={light.end}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  )
}
