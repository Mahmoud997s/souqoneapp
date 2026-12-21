import { createContext, useCallback, useContext, useEffect, useRef, type ComponentRef } from 'react'
import { useWindowDimensions, type View } from 'react-native'
import type { HomeImpressionTracker, ImpressionEntry } from './homeImpressions'

export interface HomeImpressionsValue {
  tracker: HomeImpressionTracker
  /** Each card's place in the feed (see feedPositions). */
  positions: ReadonlyMap<string, number>
}

/** The feed list's tracker; none outside a tracked feed (the old home, tests). */
export const HomeImpressionsContext = createContext<HomeImpressionsValue | null>(null)

/** Each card's place in the feed, for rows that build their own impressions. */
export function useHomeFeedPositions(): ReadonlyMap<string, number> | undefined {
  return useContext(HomeImpressionsContext)?.positions
}

/** A card has to stay this long where the slider stopped (contract: one second). */
export const SLIDER_SETTLE_MS = 1000
const HALF = 0.5

/**
 * Which cards of a slider are on screen sideways: each card is measured on the
 * screen itself, so it reads the same in Arabic (right to left) and English.
 * Measured a second after the slider stops, so a card swiped past does not count.
 */
export function useSliderImpressions(rowKey: string, entries: readonly ImpressionEntry[]) {
  const tracker = useContext(HomeImpressionsContext)?.tracker ?? null
  const { width: screenWidth } = useWindowDimensions()
  const cards = useRef<(ComponentRef<typeof View> | null)[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const entriesRef = useRef(entries)
  entriesRef.current = entries

  const measureNow = useCallback(() => {
    if (!tracker) return
    const list = entriesRef.current
    const found: ImpressionEntry[] = []
    let pending = list.length
    if (pending === 0) return
    list.forEach((entry, i) => {
      const node = cards.current[i]
      if (!node) {
        pending -= 1
        if (pending === 0) tracker.setSliderCards(rowKey, found)
        return
      }
      node.measureInWindow((x, _y, w) => {
        const shown = Math.min(x + w, screenWidth) - Math.max(x, 0)
        if (w > 0 && shown >= w * HALF) found.push(entry)
        pending -= 1
        if (pending === 0) tracker.setSliderCards(rowKey, found)
      })
    })
  }, [rowKey, screenWidth, tracker])

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const settle = useCallback(() => {
    if (!tracker) return
    cancel()
    timer.current = setTimeout(measureNow, SLIDER_SETTLE_MS)
  }, [cancel, measureNow, tracker])

  useEffect(() => {
    settle()
    return cancel
  }, [settle, cancel])

  const cardRef = useCallback(
    (index: number) => (node: ComponentRef<typeof View> | null) => {
      cards.current[index] = node
    },
    [],
  )

  return {
    cardRef,
    scrollHandlers: tracker
      ? { onScrollBeginDrag: cancel, onMomentumScrollBegin: cancel, onMomentumScrollEnd: settle, onScrollEndDrag: settle }
      : undefined,
  }
}
