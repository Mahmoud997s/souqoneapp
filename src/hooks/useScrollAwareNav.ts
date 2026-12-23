/**
 * useScrollAwareNav
 * ─────────────────────────────────────────────────────────
 * A Reanimated scroll handler that shows and hides the filters row and the
 * bottom bar from the scroll's direction, entirely on the UI thread.
 *
 * Usage:
 *   const { scrollHandler } = useScrollAwareNav()
 *   <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} />
 */
import { useEffect } from 'react'
import type { NativeScrollEvent } from 'react-native'
import { useSharedValue, useAnimatedScrollHandler, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { useNavVisibility, type NavVisibility } from '../context/NavVisibilityContext'

// ─── Tuning ──────────────────────────────────────────────
const ROW_THRESHOLD = 12   // px in one step before the filters row folds or opens
const BAR_THRESHOLD = 4    // px in one step before the bottom bar moves
const EDGE_ZONE     = 60   // this close to the page's start everything shows, and to its end the bar does

const SPRING_SHOW  = { damping: 20, stiffness: 280, mass: 0.8 }
const TIMING_HIDE  = { duration: 220 }

type ScrollPosition = Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>

/**
 * One scroll step of the show/hide rules, shared by every scroll handler that
 * drives them (the browse pages and the home).
 */
export function stepNavVisibility({ navHidden, barHidden }: NavVisibility, scroll: ScrollPosition, lastY: SharedValue<number>) {
  'worklet'
  const y = scroll.contentOffset.y
  const moved = y - lastY.value
  const left = scroll.contentSize.height - scroll.layoutMeasurement.height - y
  const atTop = y <= EDGE_ZONE
  lastY.value = y

  if (atTop || left <= EDGE_ZONE || moved < -BAR_THRESHOLD) barHidden.value = false
  else if (moved > BAR_THRESHOLD) barHidden.value = true

  if (atTop || moved <= -ROW_THRESHOLD) {
    if (navHidden.value !== 0) navHidden.value = withSpring(0, SPRING_SHOW)
  } else if (moved >= ROW_THRESHOLD && navHidden.value !== 1) {
    navHidden.value = withTiming(1, TIMING_HIDE)
  }
}

/** Momentum ended near the top: bring the filters row back. */
export function restoreNavAtTop({ navHidden }: NavVisibility, y: number) {
  'worklet'
  if (y <= EDGE_ZONE) {
    navHidden.value = withSpring(0, SPRING_SHOW)
  }
}

/** New content may be too short to scroll, and then no scroll would ever bring the bars back. */
export function showNav({ navHidden, barHidden }: NavVisibility) {
  barHidden.value = false
  navHidden.value = 0
}

export function useScrollAwareNav() {
  const nav = useNavVisibility()
  const { navHidden } = nav
  const scrollY = useSharedValue(0)
  const lastY   = useSharedValue(0)

  // A page opens at its top, wherever the page it was opened from was scrolled to.
  useEffect(() => {
    navHidden.value = 0
  }, [navHidden])

  const scrollHandler = useAnimatedScrollHandler({
    onScroll(event) {
      scrollY.value = event.contentOffset.y
      stepNavVisibility(nav, event, lastY)
    },
    onBeginDrag(event) {
      lastY.value = event.contentOffset.y
    },
    onMomentumEnd(event) {
      restoreNavAtTop(nav, event.contentOffset.y)
    },
  })

  return { scrollHandler, scrollY }
}
