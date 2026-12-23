import React, { useEffect } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { Colors } from '../../../../constants/colors'
import { useAppReducedMotion } from '../../../../utils/listing-detail/useAppReducedMotion'

const SWEEP = { duration: 1500, easing: Easing.inOut(Easing.ease) }
const LIGHT = [Colors.barFadeEnd, Colors.whiteAlpha75, Colors.barFadeEnd] as const
const LIGHT_STOPS = [0.3, 0.5, 0.7] as const
/** Leaning a little, as the drawing's light does. */
const FROM = { x: 0, y: 0.45 }
const TO = { x: 1, y: 0.55 }

/** One light that crosses everything loading inside it, from right to left, on the UI thread. None with reduced motion. */
export function Shine({ children }: { children: React.ReactNode }) {
  const isStill = useAppReducedMotion()
  return (
    <View style={s.box}>
      {children}
      {!isStill && <Light />}
    </View>
  )
}

function Light() {
  const { width } = useWindowDimensions()
  const progress = useSharedValue(0)
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, SWEEP), -1)
    return () => cancelAnimation(progress)
  }, [progress])
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: width * (1 - 2 * progress.value) }] }))
  return (
    <Animated.View testID="home-shine" pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={LIGHT} locations={LIGHT_STOPS} start={FROM} end={TO} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}

const s = StyleSheet.create({ box: { overflow: 'hidden' } })
