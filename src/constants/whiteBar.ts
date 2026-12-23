import { Platform } from 'react-native'

/** The app's bottom bar, in points (his drawing, Dec 22). */
export const WHITE_BAR = {
  height: 68,
  radius: 24,
  side: 16,
  /** On tablets the bar stops growing and stays in the middle. */
  maxWidth: 480,
  /** From the bar to the screen's edge. */
  gap: 26,
  /** The page fades into white above the bar over this much. */
  fade: 28,
  /** How far the add button rises above the bar. */
  addRise: 20,
  addSize: 56,
} as const

/**
 * The gap under the bar. The iPhone's home line fits inside the drawing's gap; Android's
 * three buttons are taller than it, and the bar stands on them.
 */
export function whiteBarGap(bottomInset: number, platformOS: string = Platform.OS): number {
  return platformOS === 'android' ? Math.max(WHITE_BAR.gap, bottomInset) : WHITE_BAR.gap
}

/** All the room the bar takes at the bottom: a page ends above it, and so do the messages that float over it. */
export function whiteBarSpace(bottomInset: number, platformOS?: string): number {
  return whiteBarGap(bottomInset, platformOS) + WHITE_BAR.height + WHITE_BAR.fade
}
