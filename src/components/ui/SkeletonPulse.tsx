import React, { useEffect } from 'react'
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { useAppReducedMotion } from '../../utils/listing-detail/useAppReducedMotion'

const DIM = 0.45
const BRIGHT = 0.9
const HALF_BEAT_MS = 800

/** One slow breath for everything loading inside it, on the UI thread. Still while motion is reduced. */
export function SkeletonPulse({ children }: { children: React.ReactNode }) {
  const isStill = useAppReducedMotion()
  const opacity = useSharedValue(BRIGHT)

  useEffect(() => {
    if (isStill) return
    opacity.value = withRepeat(withTiming(DIM, { duration: HALF_BEAT_MS }), -1, true)
    return () => {
      cancelAnimation(opacity)
      opacity.value = BRIGHT
    }
  }, [isStill, opacity])

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }))
  return <Animated.View testID="skeleton-pulse" style={style}>{children}</Animated.View>
}
