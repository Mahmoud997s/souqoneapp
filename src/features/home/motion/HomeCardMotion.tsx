import React, { createContext, useContext, useLayoutEffect, useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import type { EnterTracker } from './homeEnterTracker'

/** Pressed card size (plan 6.6: "الكارت يصغر لـ 0.965"). */
export const PRESS_SCALE = 0.965
/** A finger that moves this far is scrolling, not pressing. */
const PRESS_SLOP = 8
const PRESS_IN = { duration: 140, easing: Easing.out(Easing.quad) }
/** The card comes back with a quick spring, as the prototype's spring-fast. */
const PRESS_OUT_SPRING = { damping: 14, stiffness: 320, mass: 0.6 }
/** Entering: a smooth spring with a slight settle, as the prototype's spring-smooth. */
const ENTER_SPRING = { damping: 22, stiffness: 150, mass: 1 }
const ENTER_RISE = 16
const ENTER_FROM_SCALE = 0.97
const REDUCED_FADE = { duration: 300 }

export interface HomeMotionValue {
  tracker: EnterTracker
  /** Bumped when the section changes or the feed refreshes; each bump is a new entering round. */
  round: number
  /** Read once by the list: cards only fade in and do not shrink under the finger. */
  reduceMotion: boolean
}

const HomeMotionContext = createContext<HomeMotionValue | null>(null)
export const HomeMotionProvider = HomeMotionContext.Provider

/**
 * One home card's motion (plan 6.6): it enters once per round with a rise and
 * fade, staggered with the cards around it, and shrinks to PRESS_SCALE under the
 * finger, coming back with a spring. The touch is only watched, never taken, so
 * the card's own buttons and the list's scroll work as before. With reduced
 * motion the card fades in and does not shrink.
 */
export function HomeCardMotion({ motionKey, children }: { motionKey: string; children: React.ReactNode }) {
  const motion = useContext(HomeMotionContext)
  const reduceMotion = Boolean(motion?.reduceMotion)
  const entered = useSharedValue(motion && !motion.tracker.has(motionKey) ? 0 : 1)
  const scale = useSharedValue(1)
  const touchX = useSharedValue(0)
  const touchY = useSharedValue(0)

  const round = motion?.round
  useLayoutEffect(() => {
    if (!motion) return
    const delay = motion.tracker.claim(motionKey)
    if (delay === null) {
      entered.value = 1
      return
    }
    entered.value = 0
    entered.value = reduceMotion ? withTiming(1, REDUCED_FADE) : withDelay(delay, withSpring(1, ENTER_SPRING))
    // A new key (a recycled cell) or a new round enters again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionKey, round])

  const press = useMemo(
    () =>
      Gesture.Manual()
        .enabled(!reduceMotion)
        .shouldCancelWhenOutside(false)
        .onTouchesDown((e) => {
          const t = e.changedTouches[0]
          if (!t) return
          touchX.value = t.absoluteX
          touchY.value = t.absoluteY
          scale.value = withTiming(PRESS_SCALE, PRESS_IN)
        })
        .onTouchesMove((e) => {
          const t = e.changedTouches[0]
          if (!t) return
          if (Math.abs(t.absoluteX - touchX.value) > PRESS_SLOP || Math.abs(t.absoluteY - touchY.value) > PRESS_SLOP) {
            scale.value = withSpring(1, PRESS_OUT_SPRING)
          }
        })
        .onTouchesUp((_e, manager) => {
          scale.value = withSpring(1, PRESS_OUT_SPRING)
          manager.fail()
        })
        .onTouchesCancelled((_e, manager) => {
          scale.value = withSpring(1, PRESS_OUT_SPRING)
          manager.fail()
        }),
    [reduceMotion, scale, touchX, touchY],
  )

  const style = useAnimatedStyle(() => {
    const p = entered.value
    const opacity = p < 0 ? 0 : p > 1 ? 1 : p
    if (reduceMotion) return { opacity }
    return {
      opacity,
      transform: [
        { translateY: ENTER_RISE * (1 - p) },
        { scale: (ENTER_FROM_SCALE + (1 - ENTER_FROM_SCALE) * p) * scale.value },
      ],
    }
  })

  return (
    <GestureDetector gesture={press}>
      <Animated.View style={[s.fill, style]} testID={`home-card-motion-${motionKey}`}>
        {children}
      </Animated.View>
    </GestureDetector>
  )
}

const s = StyleSheet.create({
  // Fills its slot, so a pair's two cards keep one height and a slider's cards line up.
  fill: { flexGrow: 1 },
})
