import { Easing } from 'react-native-reanimated'

/**
 * The camera add button's draw-in loop, from the approved home prototype
 * (Dec 12): the camera is drawn line by line, the drawing fades into the
 * camera picture, the picture rests, then fades back for the next round.
 *
 * Each stroke's length is in the drawing's own units (viewBox below). The
 * prototype used pathLength="1", which react-native-svg does not support on
 * iOS and Android, so the dash runs on the measured length instead; the
 * lengths are checked against the path data in cameraDraw.spec.ts.
 */

/** One full round, as in the prototype. */
export const CAMERA_DRAW_LOOP_MS = 7000

export const CAMERA_DRAW_VIEWBOX = '138 283 1010 715'
export const CAMERA_DRAW_STROKE_WIDTH = 44

export interface CameraStroke {
  key: 'body' | 'bump' | 'lens1' | 'lens2' | 'plusv' | 'plush'
  d: string
  /** Path length in viewBox units. */
  length: number
  /** Share of the round when the stroke starts and finishes drawing. */
  from: number
  to: number
}

export const CAMERA_STROKES: readonly CameraStroke[] = [
  {
    key: 'body',
    d: 'M1097 505 L1097 880 Q1097 968 1009 968 L250 968 Q162 968 162 880 L162 540 Q162 452 250 452 L432 452 Q470 452 495 412 L530 352 Q558 305 615 305 L712 305 Q770 305 800 348 L822 385 Q838 420 858 425',
    length: 2632.1,
    from: 0,
    to: 0.14,
  },
  {
    key: 'bump',
    d: 'M276 440 L276 398 Q276 383 291 383 L392 383 Q407 383 407 398 L407 440',
    length: 233.7,
    from: 0.08,
    to: 0.14,
  },
  { key: 'lens1', d: 'M648 468 A222 222 0 1 1 647.9 468', length: 1394.9, from: 0.1, to: 0.18 },
  { key: 'lens2', d: 'M655 585 A120 120 0 1 1 654.9 585', length: 754.0, from: 0.14, to: 0.21 },
  { key: 'plusv', d: 'M1010 318 L1010 540', length: 222, from: 0.19, to: 0.23 },
  { key: 'plush', d: 'M900 428 L1122 428', length: 222, from: 0.21, to: 0.25 },
]

/** The prototype's dash: one stroke length drawn, 1.2 lengths of gap, starting 1.05 lengths in. */
export const DASH_GAP_RATIO = 1.2
export const DASH_START_RATIO = 1.05

/** CSS "ease-in-out", which the prototype used between every two keyframes. */
const cssEaseInOut = Easing.bezierFn(0.42, 0, 0.58, 1)

/** 0 before `from`, 1 after `to`, eased in between. */
export function ramp(progress: number, from: number, to: number): number {
  'worklet'
  if (progress <= from) return 0
  if (progress >= to) return 1
  return cssEaseInOut((progress - from) / (to - from))
}

/** Dash offset of one stroke at a point of the round: hidden at 1.05 lengths, drawn at 0. */
export function strokeDashoffset(progress: number, length: number, from: number, to: number): number {
  'worklet'
  return DASH_START_RATIO * length * (1 - ramp(progress, from, to))
}

/** The line drawing: shown while it draws, fades out 27%-33%, back in 97%-100%. */
export function drawingOpacity(progress: number): number {
  'worklet'
  if (progress < 0.97) return 1 - ramp(progress, 0.27, 0.33)
  return ramp(progress, 0.97, 1)
}

/** The camera picture: fades in 26%-33%, rests, fades out 92%-97%. */
export function pictureOpacity(progress: number): number {
  'worklet'
  if (progress < 0.92) return ramp(progress, 0.26, 0.33)
  return 1 - ramp(progress, 0.92, 0.97)
}
