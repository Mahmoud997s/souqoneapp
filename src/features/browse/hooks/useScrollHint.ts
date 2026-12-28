import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { useAppReducedMotion } from '../../../hooks/useAppReducedMotion'
import { BROWSE } from '../browseTokens'

const { hint: HINT } = BROWSE
const UP = { duration: HINT.riseMs, easing: Easing.out(Easing.cubic) }
const DOWN = { duration: HINT.fallMs, easing: Easing.inOut(Easing.cubic) }
/** A scroll of this many points is the reader's own. */
const SCROLLED = 2

interface ScrollHintInput {
  /** The page is in front with its ads on it. */
  isReady: boolean
  scrollY: SharedValue<number>
}

/**
 * Tells a reader who stays at the top of the page that there is more below, once: the page rises a little and comes
 * back, and then the arrow shows for a while. A touch, a scroll or another page over it ends it. Nothing is drawn again for it.
 */
export function useScrollHint({ isReady, scrollY }: ScrollHintInput) {
  const isStill = useAppReducedMotion()
  const risen = useSharedValue(0)
  const isArrowShown = useSharedValue(false)
  const { current: hint } = useRef({ isOver: false, page: 0, room: 0 })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const end = useCallback(() => {
    if (hint.isOver) return
    hint.isOver = true
    clearTimeout(timer.current)
    risen.value = withTiming(0, DOWN)
    isArrowShown.value = false
  }, [hint, risen, isArrowShown])

  const showArrow = useCallback(() => {
    isArrowShown.value = true
    timer.current = setTimeout(end, HINT.stayMs)
  }, [isArrowShown, end])

  const start = useCallback(() => {
    if (hint.page - hint.room < HINT.least) end()
    else if (isStill) showArrow()
    else {
      risen.value = withSequence(withTiming(-HINT.rise, UP), withTiming(0, DOWN))
      timer.current = setTimeout(showArrow, HINT.riseMs + HINT.fallMs)
    }
  }, [hint, isStill, risen, end, showArrow])

  useEffect(() => {
    if (!isReady || hint.isOver) return
    timer.current = setTimeout(start, HINT.afterMs)
    return end
  }, [isReady, hint, start, end])

  useAnimatedReaction(
    () => scrollY.value > SCROLLED,
    (isScrolled, wasScrolled) => {
      if (isScrolled && !wasScrolled) runOnJS(end)()
    },
  )

  const pageStyle = useAnimatedStyle(() => ({ transform: [{ translateY: risen.value }] }))
  const measures = useMemo(
    () => ({
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        hint.room = nativeEvent.layout.height
      },
      onContentSizeChange: (_width: number, height: number) => {
        hint.page = height
      },
    }),
    [hint],
  )
  return { end, measures, pageStyle, isArrowShown }
}
