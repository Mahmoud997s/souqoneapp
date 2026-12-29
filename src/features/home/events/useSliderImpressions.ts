import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import type { HomeImpressionTracker, ImpressionEntry } from './homeImpressions'
import { useSettledRow } from './useSettledRow'

/** The feed list's tracker; none outside a tracked feed. */
export const HomeImpressionsContext = createContext<HomeImpressionTracker | null>(null)

/** Which cards of one of the home's sliders are on screen sideways. The list says whether the row is. */
export function useSliderImpressions(rowKey: string, entries: readonly ImpressionEntry[]) {
  const tracker = useContext(HomeImpressionsContext)
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  const report = useMemo(
    () =>
      tracker
        ? (shown: number[]) => tracker.setSliderCards(rowKey, shown.map((index) => entriesRef.current[index]))
        : null,
    [rowKey, tracker],
  )
  const { cardRef, settle, cancel, scrollHandlers } = useSettledRow({ count: entries.length, report })

  useEffect(() => {
    settle()
    return cancel
  }, [settle, cancel])

  return { cardRef, scrollHandlers }
}
