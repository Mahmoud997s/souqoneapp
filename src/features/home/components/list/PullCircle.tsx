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
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'

const { circle, icon, turn } = HOME.pull
const SPIN = { duration: 900, easing: Easing.linear }

interface PullCircleProps {
  /** Below zero while the page is pulled down. */
  scrollY: SharedValue<number>
  isRefreshing: boolean
}

/** iPhone: the circle in the room a pull opens over the page. It turns with the finger, then by itself while the ads come. */
export function PullCircle({ scrollY, isRefreshing }: PullCircleProps) {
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
    return { opacity: Math.min(1, room / circle), transform: [{ translateY: -room / 2 - circle / 2 }] }
  })
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.max(0, -scrollY.value) * turn + spin.value}deg` }] }))
  return (
    <Animated.View testID="home-pull-circle" pointerEvents="none" style={[s.circle, place]}>
      <Animated.View style={turned}>
        <Ionicons name="refresh" size={icon} color={Colors.primaryStrong} />
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  circle: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: circle,
    height: circle,
    borderRadius: circle / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.cardMintSurface,
  },
})
