import { createContext, useMemo, useRef, useState, type ComponentRef } from 'react'
import type { View } from 'react-native'
import type { MeasureShownArea } from '../../home/events/useSettledRow'

/** A part of the page that has to know when the page moves. */
export interface PageRow {
  moving: () => void
  stopped: () => void
}

export interface PageScroll {
  /** The part of the screen the page's content shows in: under the header, above the bar. */
  measureShownArea: MeasureShownArea
  /** Tells a row when the page starts and stops moving. Returns how to stop telling it. */
  join: (row: PageRow) => () => void
}

/** How a page tells the rows inside it where they are seen; none outside an ad's page. */
export const PageScrollContext = createContext<PageScroll | null>(null)

/**
 * The page's side of it: `area` goes on the view around the scroll, `scrollProps` on the scroll
 * itself. Nothing here draws the page again while it moves.
 */
export function usePageScroll(headerHeight: number) {
  const area = useRef<ComponentRef<typeof View>>(null)
  const [rows] = useState(() => new Set<PageRow>())

  const scroll = useMemo<PageScroll>(
    () => ({
      measureShownArea: (done) =>
        area.current?.measureInWindow((_x, y, _width, height) => done(y + headerHeight, y + height)),
      join: (row) => {
        rows.add(row)
        return () => {
          rows.delete(row)
        }
      },
    }),
    [headerHeight, rows],
  )

  const scrollProps = useMemo(() => {
    const moving = () => rows.forEach((row) => row.moving())
    const stopped = () => rows.forEach((row) => row.stopped())
    return {
      onScrollBeginDrag: moving,
      onMomentumScrollBegin: moving,
      onScrollEndDrag: stopped,
      onMomentumScrollEnd: stopped,
    }
  }, [rows])

  return { area, scroll, scrollProps }
}
