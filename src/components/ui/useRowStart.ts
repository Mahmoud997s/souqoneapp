import { useCallback, useEffect, useMemo, useRef } from 'react'
import { I18nManager, type LayoutChangeEvent } from 'react-native'

/** A part of a row, by where it stands from the row's left. */
export interface RowPart {
  x: number
  width: number
}

/** The point to open a row at: its first item, moved no further than it takes to have the part in view. */
function openingPoint({ width, room }: { width: number; room: number }, x: number | undefined, partWidth: number | undefined): number {
  // A row shorter than its room is asked for less than nothing: that is where the iPhone puts its start.
  const start = I18nManager.isRTL ? width - room : 0
  if (x === undefined || partWidth === undefined) return start
  if (x < start) return Math.max(0, x)
  if (x + partWidth > start + room) return Math.min(width - room, x + partWidth - room)
  return start
}

/**
 * Keeps a row that swipes at its first item until a finger moves it, and takes it back there when it comes to hold
 * something else. The phone counts a row from its left and an Arabic one starts on its right, so a row whose items
 * come late, or change under it, may otherwise stand at its middle or its end.
 *
 * @param goTo Scrolls the row to this many points from its left, at once.
 * @param holds Says what the row holds: a new word for it takes the row back to its start.
 * @param shown A part that has to be in view, like the chosen item of a row of choices. Another one is brought into
 * view, also after a finger moved the row.
 */
export function useRowStart(goTo: (x: number) => void, holds?: string, shown?: RowPart | null) {
  const { current: row } = useRef({ width: 0, room: 0, isSwiped: false })

  const x = shown?.x
  const partWidth = shown?.width
  const goToStart = useCallback(() => {
    if (row.isSwiped || !row.width || !row.room) return
    goTo(openingPoint(row, x, partWidth))
  }, [row, goTo, x, partWidth])

  useEffect(() => {
    row.isSwiped = false
    goToStart()
  }, [row, holds, goToStart])

  return useMemo(
    () => ({
      // The iPhone holds a point short of the start to zero and only then counts it from the right, which leaves
      // a short Arabic row on its left.
      scrollToOverflowEnabled: true,
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        row.room = nativeEvent.layout.width
        goToStart()
      },
      onContentSizeChange: (width: number) => {
        row.width = width
        goToStart()
      },
      onScrollBeginDrag: () => {
        row.isSwiped = true
      },
    }),
    [row, goToStart],
  )
}
