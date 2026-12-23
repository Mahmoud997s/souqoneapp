import { useMemo } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

const PRESS_MS = { duration: 150 }

/** Shrinks a card a little under the finger, on the UI thread. A scroll that starts on the card never presses it. */
export function usePressShrink(pressedScale: number) {
  const scale = useSharedValue(1)
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  const handlers = useMemo(
    () => ({
      onPressIn: () => {
        scale.value = withTiming(pressedScale, PRESS_MS)
      },
      onPressOut: () => {
        scale.value = withTiming(1, PRESS_MS)
      },
    }),
    [scale, pressedScale],
  )
  return { style, handlers }
}
