import { useCallback, useEffect, useRef } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { settleTarget } from '../../features/home/utils/homeHeaderMotion'

/** Wait after the finger lifts or the page stops before settling, so a new drag can cancel it. */
const SETTLE_DELAY_MS = 160

/**
 * The brand header's rest point (plan 6.6): once the finger is up and the page has
 * stopped with the header half closed, scroll to fully open or fully closed.
 * `scrollTo` moves the page's own list or scroll view.
 */
export function useHeaderSettle(scrollY: SharedValue<number>, scrollTo: (offset: number) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelSettle = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])
  const settleSoon = useCallback(() => {
    cancelSettle()
    timer.current = setTimeout(() => {
      timer.current = null
      const target = settleTarget(scrollY.value)
      if (target !== null) scrollTo(target)
    }, SETTLE_DELAY_MS)
  }, [cancelSettle, scrollY, scrollTo])
  useEffect(() => cancelSettle, [cancelSettle])
  return { settleSoon, cancelSettle }
}
