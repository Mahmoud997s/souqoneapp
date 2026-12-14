/**
 * useScrollAwareNav
 * ─────────────────────────────────────────────────────────
 * Returns a Reanimated scroll handler that drives the
 * tab bar hide/show animation entirely on the UI thread.
 *
 * Usage:
 *   const { scrollHandler } = useScrollAwareNav()
 *   <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16} />
 */
import { runOnJS, useSharedValue, useAnimatedScrollHandler, useReducedMotion, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { useHeaderSettle } from '../components/navigation/useHeaderSettle'
import { useNavVisibility, TAB_BAR_H } from '../context/NavVisibilityContext'

// ─── Tuning ──────────────────────────────────────────────
const SCROLL_THRESHOLD  = 12   // px delta before triggering hide/show
const TOP_RESTORE_Y     = 60   // always restore nav when within 60px of top
const HIDE_OFFSET       = TAB_BAR_H + 40  // total translateY to push bar off screen

const SPRING_SHOW  = { damping: 20, stiffness: 280, mass: 0.8 }
const TIMING_HIDE  = { duration: 220 }

/**
 * One scroll step of the bar hide/show rule, shared by every scroll handler
 * that drives the bottom bar (legacy home and the smart home).
 */
export function stepNavVisibility(navHidden: SharedValue<number>, y: number, lastY: SharedValue<number>) {
  'worklet'
  const dy = y - lastY.value

  // ── Always restore at top ──────────────────────────
  if (y <= TOP_RESTORE_Y) {
    if (navHidden.value !== 0) {
      navHidden.value = withSpring(0, SPRING_SHOW)
    }
    lastY.value = y
    return
  }

  // ── Ignore micro-jitter ────────────────────────────
  if (Math.abs(dy) < SCROLL_THRESHOLD) {
    lastY.value = y
    return
  }

  if (dy > 0) {
    // ── Scrolling DOWN → hide ──────────────────────────
    if (navHidden.value !== 1) {
      navHidden.value = withTiming(1, TIMING_HIDE)
    }
  } else if (navHidden.value !== 0) {
    // ── Scrolling UP → show ────────────────────────────
    navHidden.value = withSpring(0, SPRING_SHOW)
  }

  lastY.value = y
}

/** Momentum ended near the top: bring the bar back. */
export function restoreNavAtTop(navHidden: SharedValue<number>, y: number) {
  'worklet'
  if (y <= TOP_RESTORE_Y) {
    navHidden.value = withSpring(0, SPRING_SHOW)
  }
}

const noScroll = () => {}

export interface ScrollAwareNavOptions {
  /**
   * The page has the brand header: once the page stops with the header half
   * closed, move it to fully open or closed with this (the page's scrollTo).
   * Skipped with reduced motion.
   */
  settleHeaderTo?: (offset: number) => void
}

export function useScrollAwareNav({ settleHeaderTo }: ScrollAwareNavOptions = {}) {
  const { navHidden } = useNavVisibility()
  const reduceMotion = useReducedMotion()
  const settle = !!settleHeaderTo && !reduceMotion

  // Track last scroll position on UI thread (no React state)
  const scrollY  = useSharedValue(0)
  const lastY    = useSharedValue(0)
  const velocity = useSharedValue(0)
  const { settleSoon, cancelSettle } = useHeaderSettle(scrollY, settleHeaderTo ?? noScroll)

  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll(event) {
        const y  = event.contentOffset.y
        scrollY.value = y
        const dy = y - lastY.value
        if (Math.abs(dy) >= SCROLL_THRESHOLD) velocity.value = dy
        stepNavVisibility(navHidden, y, lastY)
      },

      onBeginDrag(event) {
        lastY.value = event.contentOffset.y
        if (settle) runOnJS(cancelSettle)()
      },

      onEndDrag() {
        if (settle) runOnJS(settleSoon)()
      },

      onMomentumBegin() {
        if (settle) runOnJS(cancelSettle)()
      },

      onMomentumEnd(event) {
        // Restore if momentum scrolled back to top
        restoreNavAtTop(navHidden, event.contentOffset.y)
        if (settle) runOnJS(settleSoon)()
      },
    },
    [settle, settleSoon, cancelSettle],
  )

  return { scrollHandler, HIDE_OFFSET, scrollY }
}
