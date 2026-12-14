import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { StyleSheet } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { CardPressFeedbackProvider, type CardPressFeedback } from '../../../components/ui/cardPressFeedback'
import type { EnterTracker } from './homeEnterTracker'

/** Pressed card size (plan 6.6: "الكارت يصغر لـ 0.965"). */
export const PRESS_SCALE = 0.965
const PRESS_IN = { duration: 140, easing: Easing.out(Easing.quad) }
/**
 * The card waits this long under a still finger before it shrinks, as iOS lists
 * wait before they highlight a row. A touch that starts a scroll is taken by the
 * list before then, so the card never shrinks and springs back (with its photo,
 * glass and shadow drawn again on every frame) at the start of each scroll.
 */
export const PRESS_FEEDBACK_DELAY_MS = 130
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
 * One home card's motion (plan 6.6): it enters once per new card with a rise and
 * fade, staggered with the cards around it, and shrinks to PRESS_SCALE under the
 * finger, coming back with a spring. The card's own buttons report the press
 * (useCardPressFeedback), and the card itself takes a touch no button took, so
 * no gesture watches every touch while the list scrolls; a scroll that takes the
 * touch ends the press as before. With reduced motion the card fades in and does
 * not shrink.
 *
 * The list recycles this view for another card: the old card's animations stop
 * there and the new card starts from rest.
 */
export function HomeCardMotion({ motionKey, children }: { motionKey: string; children: React.ReactNode }) {
  const motion = useContext(HomeMotionContext)
  const reduceMotion = Boolean(motion?.reduceMotion)
  const entered = useSharedValue(motion && !motion.tracker.has(motionKey) ? 0 : 1)
  const scale = useSharedValue(1)

  const round = motion?.round
  useLayoutEffect(() => {
    // A recycled view may still be running the last card's press or entry.
    cancelAnimation(scale)
    scale.value = 1
    cancelAnimation(entered)
    if (!motion) {
      entered.value = 1
      return
    }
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

  // The card's buttons wait for the press themselves (delayPressIn), so their press-in
  // shrinks at once. A touch the card takes itself (no button under it) waits here,
  // and ends with no animation when the scroll takes it before the wait is over.
  const ownTouchAt = useRef(0)
  const press = useMemo<CardPressFeedback>(
    () =>
      reduceMotion
        ? {}
        : {
            delayPressIn: PRESS_FEEDBACK_DELAY_MS,
            unstable_pressDelay: PRESS_FEEDBACK_DELAY_MS,
            onPressIn: () => {
              scale.value = withTiming(PRESS_SCALE, PRESS_IN)
            },
            onPressOut: () => {
              scale.value = withSpring(1, PRESS_OUT_SPRING)
            },
          },
    [reduceMotion, scale],
  )
  const onOwnTouchStart = useCallback(() => {
    ownTouchAt.current = Date.now()
    scale.value = withDelay(PRESS_FEEDBACK_DELAY_MS, withTiming(PRESS_SCALE, PRESS_IN))
  }, [scale])
  const onOwnTouchEnd = useCallback(() => {
    const started = Date.now() - ownTouchAt.current >= PRESS_FEEDBACK_DELAY_MS
    ownTouchAt.current = 0
    scale.value = started ? withSpring(1, PRESS_OUT_SPRING) : 1
  }, [scale])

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

  // A touch on a part of the card that is not a button (a badge, the border) still
  // shrinks it, as before, and does nothing else. Buttons answer first, so this
  // only takes touches no button took; the list's scroll takes it back as usual.
  const onStartShouldSetResponder = useCallback(() => !reduceMotion, [reduceMotion])
  const onResponderTerminationRequest = useCallback(() => true, [])

  return (
    <CardPressFeedbackProvider value={press}>
      <Animated.View
        style={[s.fill, style]}
        testID={`home-card-motion-${motionKey}`}
        onStartShouldSetResponder={onStartShouldSetResponder}
        onResponderGrant={onOwnTouchStart}
        onResponderRelease={onOwnTouchEnd}
        onResponderTerminate={onOwnTouchEnd}
        onResponderTerminationRequest={onResponderTerminationRequest}
      >
        {children}
      </Animated.View>
    </CardPressFeedbackProvider>
  )
}

const s = StyleSheet.create({
  // Fills its slot, so a pair's two cards keep one height and a slider's cards line up.
  fill: { flexGrow: 1 },
})
