import React, { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { Colors } from '../../../constants/colors'

const SIZE = 36
const ICON = 20
/** Degrees for each point the finger pulls. */
const TURN = 4
const SPIN = { duration: 900, easing: Easing.linear }

interface PullCircleProps {
  testID: string
  /** Below zero while the page is pulled down. */
  scrollY: SharedValue<number>
  isRefreshing: boolean
}

/** iPhone: the circle in the room a pull opens over the page. It turns with the finger, then by itself while the ads come. */
export function PullCircle({ testID, scrollY, isRefreshing }: PullCircleProps) {
  const spin = useSharedValue(0)
  useEffect(() => {
    if (!isRefreshing) return
    spin.value = withRepeat(withTiming(360, SPIN), -1)
    return () => {
      cancelAnimation(spin)
      spin.value = 0
    }
  }, [isRefreshing, spin])

  // It stands in the middle of the room, and shows as the room gets tall enough for it.
  const place = useAnimatedStyle(() => {
    const room = Math.max(0, -scrollY.value)
    return { opacity: Math.min(1, room / SIZE), transform: [{ translateY: -room / 2 - SIZE / 2 }] }
  })
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.max(0, -scrollY.value) * TURN + spin.value}deg` }] }))
  return (
    <Animated.View testID={testID} pointerEvents="none" style={[s.circle, place]}>
      <Animated.View style={turned}>
        <Ionicons name="refresh" size={ICON} color={Colors.primaryStrong} />
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  circle: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
})
