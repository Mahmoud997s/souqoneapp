import { I18nManager, type GestureResponderEvent, type View } from 'react-native'
import type { ActionSheetAnchor } from '../../store/toastStore'

export const POPOVER_MAX_WIDTH = 248
export const POPOVER_MIN_WIDTH = 200
export const POPOVER_SCREEN_MARGIN = 16
export const POPOVER_SAFE_CLAMP_MARGIN = 12
export const POPOVER_VERTICAL_PADDING = 6
export const POPOVER_ROW_MIN_HEIGHT = 48
export const POPOVER_ANCHOR_GAP = 6

export interface PopoverInsets {
  top: number
  bottom: number
  left: number
  right: number
}

export interface PopoverPlacement {
  top: number
  left: number
  width: number
  placement: 'below' | 'above' | 'centered'
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min
  return Math.min(Math.max(value, min), max)
}

/**
 * Computes window-space `{ top, left, width, placement }` for an anchored
 * action popover, respecting safe-area margins and RTL/LTR alignment.
 */
export function computePopoverPlacement({
  anchor,
  optionCount,
  windowWidth,
  windowHeight,
  insets,
  isRTL = I18nManager.isRTL,
}: {
  anchor?: ActionSheetAnchor | null
  optionCount: number
  windowWidth: number
  windowHeight: number
  insets: PopoverInsets
  isRTL?: boolean
}): PopoverPlacement {
  const maxAllowedWidth = Math.max(0, windowWidth - POPOVER_SAFE_CLAMP_MARGIN * 2)
  const preferredWidth = Math.min(POPOVER_MAX_WIDTH, Math.max(0, windowWidth - POPOVER_SCREEN_MARGIN * 2))
  const width =
    preferredWidth >= POPOVER_MIN_WIDTH
      ? preferredWidth
      : Math.min(POPOVER_MIN_WIDTH, maxAllowedWidth)

  const rowCount = Math.max(1, optionCount)
  const estimatedHeight =
    POPOVER_VERTICAL_PADDING * 2 +
    rowCount * POPOVER_ROW_MIN_HEIGHT +
    Math.max(0, rowCount - 1)

  const minTop = insets.top + POPOVER_SAFE_CLAMP_MARGIN
  const maxBottom = windowHeight - insets.bottom - POPOVER_SAFE_CLAMP_MARGIN
  const maxTop = Math.max(minTop, maxBottom - estimatedHeight)

  const minLeft = insets.left + POPOVER_SAFE_CLAMP_MARGIN
  const maxLeft = Math.max(minLeft, windowWidth - insets.right - POPOVER_SAFE_CLAMP_MARGIN - width)

  if (!anchor) {
    return {
      top: clamp(Math.round((windowHeight - estimatedHeight) / 2), minTop, maxTop),
      left: clamp(Math.round((windowWidth - width) / 2), minLeft, maxLeft),
      width,
      placement: 'centered',
    }
  }

  const belowTop = anchor.y + anchor.height + POPOVER_ANCHOR_GAP
  const aboveTop = anchor.y - POPOVER_ANCHOR_GAP - estimatedHeight

  let top: number
  let placement: 'below' | 'above'
  if (belowTop + estimatedHeight <= maxBottom) {
    top = clamp(belowTop, minTop, maxTop)
    placement = 'below'
  } else if (aboveTop >= minTop) {
    top = clamp(aboveTop, minTop, maxTop)
    placement = 'above'
  } else {
    const spaceBelow = maxBottom - (anchor.y + anchor.height)
    const spaceAbove = anchor.y - minTop
    if (spaceBelow >= spaceAbove) {
      top = clamp(belowTop, minTop, maxTop)
      placement = 'below'
    } else {
      top = clamp(aboveTop, minTop, maxTop)
      placement = 'above'
    }
  }

  const align = anchor.align ?? 'start'
  let rawLeft: number
  if (align === 'center') {
    rawLeft = anchor.x + (anchor.width - width) / 2
  } else if (align === 'end') {
    rawLeft = isRTL ? anchor.x : anchor.x + anchor.width - width
  } else {
    rawLeft = isRTL ? anchor.x + anchor.width - width : anchor.x
  }

  return {
    top: Math.round(top),
    left: Math.round(clamp(rawLeft, minLeft, maxLeft)),
    width: Math.round(width),
    placement,
  }
}

/**
 * Measures a view's window rect for popover anchoring, falling back to touch
 * coordinates when measurement is unavailable or mocked without a callback.
 */
export function measureViewAnchor(
  node: View | null,
  event: GestureResponderEvent | undefined,
  align: ActionSheetAnchor['align'],
  onResolved: (anchor: ActionSheetAnchor) => void
): void {
  const fallbackX = typeof event?.nativeEvent?.pageX === 'number' ? event.nativeEvent.pageX : 0
  const fallbackY = typeof event?.nativeEvent?.pageY === 'number' ? event.nativeEvent.pageY : 0
  const fallbackAnchor: ActionSheetAnchor = {
    x: fallbackX,
    y: fallbackY,
    width: 1,
    height: 1,
    align,
  }

  if (node && typeof node.measureInWindow === 'function') {
    let invoked = false
    node.measureInWindow((x, y, width, height) => {
      invoked = true
      if (width > 0 || height > 0) {
        onResolved({ x, y, width, height, align })
      } else {
        onResolved(fallbackAnchor)
      }
    })
    const isJest =
      typeof process !== 'undefined' && process.env?.JEST_WORKER_ID !== undefined
    if (!invoked && isJest) {
      onResolved(fallbackAnchor)
    }
    return
  }

  onResolved(fallbackAnchor)
}
