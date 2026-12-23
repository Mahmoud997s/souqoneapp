import React, { useEffect } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { createShadow } from '../../../../constants/shadows'
import { HOME } from '../../homeTokens'
import { HOME_FEED_TEXTS } from '../../utils/homeFeedTexts'

const RISE = 12
const SPRING = { damping: 13, stiffness: 260, mass: 0.7 }
const HIT_SLOP = { top: 5, bottom: 5 }

interface NewAdsPillProps {
  count: number
  capped: boolean
  onPress: () => void
}

/** How many ads came since the page loaded, under the sticky bar. A press shows them. */
export function NewAdsPill({ count, capped, onPress }: NewAdsPillProps) {
  if (count <= 0) return null
  return <Pill text={HOME_FEED_TEXTS.newAds(count, capped)} onPress={onPress} />
}

function Pill({ text, onPress }: { text: string; onPress: () => void }) {
  const entered = useSharedValue(0)
  useEffect(() => {
    entered.value = withSpring(1, SPRING)
  }, [entered])
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, entered.value),
    transform: [{ translateY: -RISE * (1 - entered.value) }],
  }))
  return (
    <Animated.View pointerEvents="box-none" style={[s.place, style]}>
      <Pressable
        testID="home-new-ads-pill"
        style={({ pressed }) => [s.pill, pressed && s.pressed]}
        onPress={onPress}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={text}
      >
        <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {text}
        </Text>
        <Ionicons name="arrow-up" size={13} color={Colors.white} />
      </Pressable>
    </Animated.View>
  )
}

interface NewAdsRoomProps {
  isOpen: boolean
  scrollY: SharedValue<number>
}

/** The pill's own room under the header. It opens only at the page's top, so nothing moves under a reader further down. */
export function NewAdsRoom({ isOpen, scrollY }: NewAdsRoomProps) {
  const height = useSharedValue(0)
  useAnimatedReaction(
    () => {
      if (!isOpen) return 'closed'
      return scrollY.value <= 0 ? 'open' : 'as it is'
    },
    (room, before) => {
      if (room === before || room === 'as it is') return
      height.value = withTiming(room === 'open' ? HOME.newAds.room : 0)
    },
  )
  const style = useAnimatedStyle(() => ({ height: height.value }))
  return <Animated.View style={style} testID="home-new-ads-room" />
}

const s = StyleSheet.create({
  place: {
    position: 'absolute',
    top: HOME.stickyBar.height + HOME.newAds.top,
    start: 0,
    end: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: CardSystem.radius.badge,
    backgroundColor: Colors.primaryStrong,
    ...createShadow({ color: Colors.primaryStrong, offsetY: 6, opacity: 0.38, radius: 9, elevation: 5, tintAndroid: true }),
  },
  pressed: { transform: [{ scale: 0.95 }] },
  text: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.newAds.text,
    lineHeight: HOME.newAds.textLine,
    color: Colors.white,
    writingDirection: 'rtl',
  },
})
