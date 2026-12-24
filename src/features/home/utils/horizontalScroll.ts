import type { NativeScrollEvent } from 'react-native'

type RowScroll = Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>

/**
 * How far a row has been swiped from its first item. A scroll event counts from the
 * screen's left on both platforms, and in Arabic the first item is on the right.
 */
export function swipedFromStart({ contentOffset, contentSize, layoutMeasurement }: RowScroll, isRTL: boolean): number {
  'worklet'
  return isRTL ? contentSize.width - layoutMeasurement.width - contentOffset.x : contentOffset.x
}

/** The other way round: where to scroll a row to, so that it is swiped this far. `hidden` is what of the row is off the screen. */
export function offsetOfSwipe(swiped: number, hidden: number, isRTL: boolean): number {
  const reached = Math.min(swiped, hidden)
  return isRTL ? hidden - reached : reached
}
