import { I18nManager, type NativeScrollEvent } from 'react-native'

/**
 * How far a row has been swiped from its first item. A scroll event counts from the
 * screen's left on both platforms, and in Arabic the first item is on the right.
 */
export function swipedFromStart({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent): number {
  return I18nManager.isRTL ? contentSize.width - layoutMeasurement.width - contentOffset.x : contentOffset.x
}
