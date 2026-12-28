import { useCallback, useEffect, useMemo, useRef } from 'react'
import { I18nManager, type LayoutChangeEvent } from 'react-native'

/**
 * Keeps a row that swipes at its first item until a finger moves it, and takes it back there when it comes to hold
 * something else. The phone counts a row from its left and an Arabic one starts on its right, so a row whose items
 * come late, or change under it, may otherwise stand at its middle or its end.
 *
 * @param goTo Scrolls the row to this many points from its left, at once.
 * @param holds Says what the row holds: a new word for it takes the row back to its start.
 */
export function useRowStart(goTo: (x: number) => void, holds?: string) {
  const { current: row } = useRef({ width: 0, room: 0, isSwiped: false })

  const goToStart = useCallback(() => {
    if (row.isSwiped || !row.width || !row.room) return
    // A row shorter than its room is asked for less than nothing: that is where the iPhone puts its start.
    goTo(I18nManager.isRTL ? row.width - row.room : 0)
  }, [row, goTo])

  useEffect(() => {
    row.isSwiped = false
    goToStart()
  }, [row, holds, goToStart])

  return useMemo(
    () => ({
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
