import { Easing, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated'

interface DropBar {
  height: number
  slideMs: number
  fadeMs: number
}

const SETTLE = Easing.bezier(0.22, 1, 0.36, 1)
/** Far enough up to take the bar's shadow with it. */
const AWAY = 1.15

/** A bar that slides down into its place when it is wanted, and cannot be touched while it is away. */
export function useDropBar(isShown: SharedValue<boolean>, { height, slideMs, fadeMs }: DropBar) {
  return useAnimatedStyle(() => ({
    opacity: withTiming(isShown.value ? 1 : 0, { duration: fadeMs }),
    transform: [{ translateY: withTiming(isShown.value ? 0 : -height * AWAY, { duration: slideMs, easing: SETTLE }) }],
    pointerEvents: isShown.value ? 'auto' : 'none',
  }))
}
