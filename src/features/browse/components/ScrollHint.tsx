import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useMayMove, useWhile } from '../../../components/ui/motion/useWhile'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { createShadow } from '../../../constants/shadows'
import { whiteBarSpace } from '../../../constants/whiteBar'
import { BROWSE_TEXTS as T } from '../browseTexts'
import { BROWSE } from '../browseTokens'

const { hint: HINT } = BROWSE
const STEP = { duration: HINT.stepMs, easing: Easing.inOut(Easing.quad) }
const FOREVER = -1

/** The small arrow that moves over the bottom bar, with what to do under it. Touches go through it. */
export const ScrollHint = React.memo(function ScrollHint({ isShown }: { isShown: SharedValue<boolean> }) {
  const insets = useSafeAreaInsets()
  const step = useSharedValue(0)
  useWhile(
    useMayMove({ areShown: isShown, isPageOpen: true }),
    () => {
      'worklet'
      step.value = withRepeat(withTiming(HINT.step, STEP), FOREVER, true)
    },
    () => {
      'worklet'
      step.value = withTiming(0, STEP)
    },
  )
  const look = useAnimatedStyle(() => ({ opacity: withTiming(isShown.value ? 1 : 0, { duration: HINT.fadeMs }) }))
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateY: step.value }] }))
  return (
    <Animated.View
      testID="browse-scroll-hint"
      style={[s.hint, { bottom: whiteBarSpace(insets.bottom) }, look]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={arrow} testID="browse-scroll-arrow">
        <Ionicons name="chevron-down" size={HINT.icon} color={Colors.primaryStrong} />
      </Animated.View>
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.scrollHint}
      </Text>
    </Animated.View>
  )
})

const s = StyleSheet.create({
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    height: HINT.height,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: HINT.side,
    borderRadius: HINT.height / 2,
    backgroundColor: Colors.white,
    ...createShadow({ color: Colors.barShadow, offsetY: 6, opacity: 0.12, radius: 10, elevation: 4 }),
  },
  text: { ...HINT.text, color: Colors.primaryStrong, writingDirection: 'rtl' },
})
