import React, { useCallback, useRef } from 'react'
import { ScrollView, type ScrollViewInstance, type ScrollViewProps } from 'react-native'
import { useRowStart, type RowPart } from './useRowStart'

type SwipeRowProps = Omit<
  ScrollViewProps,
  'horizontal' | 'showsHorizontalScrollIndicator' | keyof ReturnType<typeof useRowStart>
> & {
  /** A part that has to be in view, like the chosen item of a row of choices. */
  shown?: RowPart | null
}

/**
 * A row of a few small things that swipes sideways and opens at the first of them, or as near to it as has `shown`
 * in view. It draws them all: a row of
 * listings is a `HorizontalCardRow`, which draws those near the screen.
 */
export function SwipeRow({ shown, ...props }: SwipeRowProps) {
  const row = useRef<ScrollViewInstance>(null)
  const goTo = useCallback((x: number) => row.current?.scrollTo({ x, animated: false }), [])
  const start = useRowStart(goTo, undefined, shown)
  return <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} {...props} {...start} />
}
