import { useCallback } from 'react'
import * as Haptics from 'expo-haptics'
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { useCardMotionList } from './CardImageParallax'

/**
 * Heart pop (smart home plan 6.6, prototype sqHeartPop): 1 → 0.72 → 1.28 → 1 over
 * 500 ms with a light tap of the phone, when a card in the home feed is saved.
 * Outside that feed, and for unsaving, nothing moves. With reduced motion only
 * the tap is felt.
 */
export const HEART_POP_MS = 500
const POP_STEPS = [
  { to: 0.72, ms: HEART_POP_MS * 0.25 },
  { to: 1.28, ms: HEART_POP_MS * 0.35 },
  { to: 1, ms: HEART_POP_MS * 0.4 },
] as const

export function useHeartPulse() {
  const { inList: active, reduceMotion } = useCardMotionList()
  const scale = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  const pulse = useCallback(
    (nowFavorite: boolean) => {
      if (!active || !nowFavorite) return
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
      if (reduceMotion) return
      scale.value = 1
      scale.value = withSequence(
        ...POP_STEPS.map((step) => withTiming(step.to, { duration: step.ms })),
      )
    },
    [active, reduceMotion, scale],
  )

  return { style, pulse }
}
