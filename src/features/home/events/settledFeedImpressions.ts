import { useCallback, useEffect, useRef } from 'react'

/** Contract section 7: a card is seen when half of it has been on screen for a second. */
export const FEED_SETTLE_MS = 1000
const HALF = 0.5

/** The part of the list's handle the impression read needs (FlashList's own ref methods). */
export interface FeedListMeasure {
  getWindowSize(): { width: number; height: number } | undefined
  getAbsoluteLastScrollOffset(): number
  getFirstItemOffset(): number
  computeVisibleIndices(): { startIndex: number; endIndex: number }
  getLayout(index: number): { y: number; height: number } | undefined
}

/**
 * The rows at least half on screen where the list rests now: the same rule and
 * the same numbers FlashList's own viewability uses, read once instead of on
 * every scroll event.
 */
export function halfVisibleIndices(list: FeedListMeasure): number[] {
  const size = list.getWindowSize()
  if (!size || size.height <= 0) return []
  const offset = list.getAbsoluteLastScrollOffset() - list.getFirstItemOffset()
  const { startIndex, endIndex } = list.computeVisibleIndices()
  const out: number[] = []
  for (let i = Math.max(0, startIndex); i <= endIndex; i += 1) {
    const layout = list.getLayout(i)
    if (!layout || layout.height <= 0) continue
    const top = layout.y - offset
    const shown = Math.min(top + layout.height, size.height) - Math.max(top, 0)
    if (shown >= layout.height * HALF) out.push(i)
  }
  return out
}

/**
 * Plan 6.4 impressions for the feed's own rows, read a second after the list
 * comes to rest (as the sliders already do), so nothing runs per scroll frame.
 * `onMoveStart` is called when a drag or a fling starts, `onRest` when the
 * finger lifts or the fling ends. New rows (first load, a new page, a refresh)
 * are read once the list is still.
 */
export function useSettledFeedImpressions<T>(
  getList: () => FeedListMeasure | null | undefined,
  data: readonly T[],
  report: (rows: T[]) => void,
): { onRest: () => void; onMoveStart: () => void } {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const moving = useRef(false)
  const dataRef = useRef(data)
  dataRef.current = data
  const reportRef = useRef(report)
  reportRef.current = report
  const getListRef = useRef(getList)
  getListRef.current = getList

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const schedule = useCallback(() => {
    cancel()
    timer.current = setTimeout(() => {
      timer.current = null
      if (moving.current) return
      const list = getListRef.current()
      if (!list) return
      const rows = dataRef.current
      const shown: T[] = []
      for (const i of halfVisibleIndices(list)) {
        const row = rows[i]
        if (row !== undefined && row !== null) shown.push(row)
      }
      reportRef.current(shown)
    }, FEED_SETTLE_MS)
  }, [cancel])

  const onMoveStart = useCallback(() => {
    moving.current = true
    cancel()
  }, [cancel])

  const onRest = useCallback(() => {
    moving.current = false
    schedule()
  }, [schedule])

  useEffect(() => {
    if (data.length > 0 && !moving.current) schedule()
  }, [data, schedule])
  useEffect(() => cancel, [cancel])

  return { onRest, onMoveStart }
}
