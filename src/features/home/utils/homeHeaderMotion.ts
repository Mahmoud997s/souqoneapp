/**
 * Plan 6.6: the numbers behind the smart home header. Every function here is a
 * worklet, so the header, the category fold and the list all read the same
 * math on the UI thread. Distances are list scroll in px.
 */

/** Title leaves the top row over this scroll range. */
export const TITLE_FROM = 2
export const TITLE_TO = 36
/** The one search bar rises and shrinks into the top row over this range. */
export const BAR_FROM = 4
export const BAR_TO = 90
/** The chat button shrinks to make room for the bar over this range. */
export const CHAT_FROM = 46
export const CHAT_TO = 90
/** Scroll at which the header is fully closed; it rests at 0 or here. */
export const HEADER_SNAP = 90
/** Stopped between 0 and HEADER_SNAP: open again below this share, close above it. */
export const HEADER_SETTLE_AT = 0.45
/** Height of the section tabs row that opens under the closed header: 4 + tab 30 + 3. */
export const HEADER_TABS_H = 37
/** The category fold starts only after the header has closed. */
export const FOLD_START = HEADER_SNAP
export const FOLD_MIN_SPAN = 60
export const FOLD_SPAN_SHARE = 0.7

/** Spring used to follow the scroll (plan 6.6: a fast drag reads as motion, not a jump). */
export const HEADER_FOLLOW_SPRING = { damping: 26, stiffness: 320, mass: 0.6 } as const

export function clamp01(v: number): number {
  'worklet'
  return v < 0 ? 0 : v > 1 ? 1 : v
}

/** Ease in and out (plan 6.6: "بتهدئة في الأول والآخر"). */
export function easeInOut(t: number): number {
  'worklet'
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeOut(t: number): number {
  'worklet'
  return 1 - Math.pow(1 - clamp01(t), 3)
}

/** Ease with a small overshoot, for the tabs dropping in. */
export function easeBack(t: number): number {
  'worklet'
  const c = 1.6
  const x = clamp01(t)
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}

export function progressBetween(y: number, from: number, to: number): number {
  'worklet'
  return easeInOut((y - from) / (to - from))
}

export interface HeaderProgress {
  /** Title out. */
  title: number
  /** Search bar morph. */
  bar: number
  /** Chat button shrink. */
  chat: number
}

export function headerProgress(y: number): HeaderProgress {
  'worklet'
  return {
    title: progressBetween(y, TITLE_FROM, TITLE_TO),
    bar: progressBetween(y, BAR_FROM, BAR_TO),
    chat: progressBetween(y, CHAT_FROM, CHAT_TO),
  }
}

/**
 * Where the list should rest when scrolling stops with the header half closed,
 * or null when it is already at a rest point.
 */
export function settleTarget(y: number): number | null {
  'worklet'
  if (y <= 0 || y >= HEADER_SNAP) return null
  return y < HEADER_SNAP * HEADER_SETTLE_AT ? 0 : HEADER_SNAP
}

export function foldSpan(gridHeight: number): number {
  'worklet'
  return Math.max(FOLD_MIN_SPAN, gridHeight * FOLD_SPAN_SHARE)
}

/** 0 = category grid open in the list, 1 = folded into the header tabs. */
export function foldProgress(y: number, gridHeight: number): number {
  'worklet'
  return clamp01((y - FOLD_START) / foldSpan(gridHeight))
}

/** Highest scroll the header motion cares about; the follow spring stays short after a long scroll. */
export function motionCeiling(gridHeight: number): number {
  'worklet'
  return FOLD_START + foldSpan(gridHeight) + 1
}

/** Share of the tabs row that is open. */
export function tabsOpen(fold: number): number {
  'worklet'
  return easeOut(fold / 0.5)
}

/** One grid tile folding away, one after another. */
export function tileFold(fold: number, index: number): number {
  'worklet'
  return easeOut((fold - index * 0.06) / 0.55)
}

/** The categories card's own opacity while its pieces fold away (prototype: from 25% to 75% of the fold). */
export function cardOpacity(fold: number): number {
  'worklet'
  return 1 - easeOut((fold - 0.25) / 0.5)
}

/** One header tab dropping in, one after another (raw, before easing). */
export function tabFold(fold: number, index: number): number {
  'worklet'
  return clamp01((fold - 0.15 - index * 0.07) / 0.45)
}

export function lerp(a: number, b: number, t: number): number {
  'worklet'
  return a + (b - a) * t
}
