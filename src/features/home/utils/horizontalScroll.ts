import { I18nManager, type NativeScrollEvent } from 'react-native'

/**
 * How far a row has been swiped from its first item. A scroll event counts from the
 * screen's left on both platforms, and in Arabic the first item is on the right.
 */
export function swipedFromStart({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent): number {
  return I18nManager.isRTL ? contentSize.width - layoutMeasurement.width - contentOffset.x : contentOffset.x
}

interface Span {
  x: number
  width: number
}

/** The scroll that puts an item in the middle of its row, or as near as the row's ends allow. */
export function scrollToMiddle(item: Span, viewWidth: number, contentWidth: number): number {
  const middle = item.x + item.width / 2 - viewWidth / 2
  return Math.max(0, Math.min(middle, contentWidth - viewWidth))
}
