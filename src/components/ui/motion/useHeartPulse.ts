import { useCallback } from 'react'
import * as Haptics from 'expo-haptics'
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'

/** The heart grows, dips and settles (his drawing: 0.38 s). */
export const HEART_PULSE = [
  { to: 1.35, ms: 152 },
  { to: 0.92, ms: 114 },
  { to: 1, ms: 114 },
] as const

/** The heart beats once, with a light tap of the phone, when a card is saved. With reduced motion only the tap is felt. */
export function useHeartPulse() {
  const scale = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  const pulse = useCallback(
    (nowFavorite: boolean) => {
      if (!nowFavorite) return
      // A phone that can't vibrate has nothing to tell the user.
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
      scale.value = withSequence(...HEART_PULSE.map(({ to, ms }) => withTiming(to, { duration: ms })))
    },
    [scale],
  )

  return { style, pulse }
}
