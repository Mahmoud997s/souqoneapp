/**
 * Transform-only shape motion (the FLIP way animators use): a view is laid out
 * once at a fixed rectangle, and every frame only moves and scales it to where
 * the motion says it is now. Nothing is laid out again, so a frame costs the GPU
 * a matrix, not the layout engine a pass.
 *
 * Rectangles are measured from the start edge (the right edge in Arabic), the
 * same way `start` is in a style. Transforms move in screen pixels, so every
 * horizontal move goes through `dir` (1 left to right, -1 right to left).
 *
 * Every function here is a worklet with no default parameters: a default would
 * read a captured name before the worklet has unpacked it on the UI thread.
 */

export interface ChromeRect {
  /** Distance of the start edge from the parent's start edge. */
  start: number
  top: number
  width: number
  height: number
}

export type ChromeTransform = (
  | { translateX: number }
  | { translateY: number }
  | { scaleX: number }
  | { scaleY: number }
  | { scale: number }
)[]

export function lerpRect(a: ChromeRect, b: ChromeRect, t: number): ChromeRect {
  'worklet'
  return {
    start: a.start + (b.start - a.start) * t,
    top: a.top + (b.top - a.top) * t,
    width: a.width + (b.width - a.width) * t,
    height: a.height + (b.height - a.height) * t,
  }
}

/**
 * Draws a view laid out at `base` over `target`: moved centre to centre, then
 * scaled about its own centre (React Native scales about the centre).
 */
export function rectToRect(base: ChromeRect, target: ChromeRect, dir: number): ChromeTransform {
  'worklet'
  const dx = target.start + target.width / 2 - (base.start + base.width / 2)
  const dy = target.top + target.height / 2 - (base.top + base.height / 2)
  return [
    { translateX: dir * dx },
    { translateY: dy },
    { scaleX: base.width > 0 ? target.width / base.width : 1 },
    { scaleY: base.height > 0 ? target.height / base.height : 1 },
  ]
}

/**
 * Moves (never scales) something that sits at the start edge of `base` so it
 * keeps the same place against the start edge of `target`, centred on its height.
 */
export function followStart(base: ChromeRect, target: ChromeRect, dir: number): ChromeTransform {
  'worklet'
  return [
    { translateX: dir * (target.start - base.start) },
    { translateY: target.top + target.height / 2 - (base.top + base.height / 2) },
  ]
}

/** The same for something that sits at the end edge. */
export function followEnd(base: ChromeRect, target: ChromeRect, dir: number): ChromeTransform {
  'worklet'
  return [
    { translateX: dir * (target.start + target.width - (base.start + base.width)) },
    { translateY: target.top + target.height / 2 - (base.top + base.height / 2) },
  ]
}

/**
 * Opacity of the layer that takes over between `from` and `to` of a 0..1 motion:
 * 0 before, 1 after, eased in and out between. Its partner fades by 1 minus this.
 */
export function handOver(t: number, from: number, to: number): number {
  'worklet'
  if (to <= from) return t >= to ? 1 : 0
  const x = (t - from) / (to - from)
  const c = x < 0 ? 0 : x > 1 ? 1 : x
  return c * c * (3 - 2 * c)
}

/**
 * Slide that shows only the top `visible` px of a layer laid out `full` px tall
 * (a header that shortens): the layer moves up by what is hidden.
 */
export function revealTop(full: number, visible: number): number {
  'worklet'
  return visible >= full ? 0 : visible - full
}
