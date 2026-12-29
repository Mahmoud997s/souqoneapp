import { useCallback, useRef, type ComponentRef } from 'react'
import { useWindowDimensions, type View } from 'react-native'

/** A card has to stay this long where the row stopped (contract: one second). */
export const ROW_SETTLE_MS = 1000
const HALF = 0.5

/** The part of the screen a row can be seen in, from top to bottom. */
export type MeasureShownArea = (done: (top: number, bottom: number) => void) => void

interface SettledRow {
  /** How many cards the row has. */
  count: number
  /** Told which cards are on screen after the row stopped; null while nothing is counted. */
  report: ((shown: number[]) => void) | null
  /** For a row that may be above or below the screen: half of a card's height has to be inside it. */
  measureArea?: MeasureShownArea
}

/**
 * Which cards of a swiped row are on screen: each card is measured on the screen
 * itself, so it reads the same in Arabic (right to left) and English. Measured a
 * second after `settle`, so a card swiped past does not count.
 */
export function useSettledRow({ count, report, measureArea }: SettledRow) {
  const { width: screenWidth } = useWindowDimensions()
  const cards = useRef<(ComponentRef<typeof View> | null)[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countRef = useRef(count)
  countRef.current = count

  const measureCards = useCallback(
    (tell: (shown: number[]) => void, top: number, bottom: number) => {
      const shown: number[] = []
      let pending = countRef.current
      const done = () => {
        pending -= 1
        if (pending === 0) tell(shown)
      }
      for (let index = 0; index < countRef.current; index++) {
        const node = cards.current[index]
        if (!node) {
          done()
          continue
        }
        node.measureInWindow((x, y, w, h) => {
          const across = Math.min(x + w, screenWidth) - Math.max(x, 0)
          const down = Math.min(y + h, bottom) - Math.max(y, top)
          if (w > 0 && across >= w * HALF && down >= h * HALF) shown.push(index)
          done()
        })
      }
    },
    [screenWidth],
  )

  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const settle = useCallback(() => {
    if (!report) return
    cancel()
    timer.current = setTimeout(() => {
      if (measureArea) measureArea((top, bottom) => measureCards(report, top, bottom))
      // A row that is only counted while it is on screen has nothing to check up and down.
      else measureCards(report, -Infinity, Infinity)
    }, ROW_SETTLE_MS)
  }, [cancel, measureArea, measureCards, report])

  const cardRef = useCallback(
    (index: number) => (node: ComponentRef<typeof View> | null) => {
      cards.current[index] = node
    },
    [],
  )

  return {
    cardRef,
    settle,
    cancel,
    scrollHandlers: report
      ? { onScrollBeginDrag: cancel, onMomentumScrollBegin: cancel, onMomentumScrollEnd: settle, onScrollEndDrag: settle }
      : undefined,
  }
}
