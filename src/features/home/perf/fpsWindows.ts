/** How often the counter updates its numbers. */
export const FPS_WINDOW_MS = 500
/** How far back "lowest" looks: 10 windows of 500 ms. */
export const FPS_HISTORY_WINDOWS = 10

export interface FpsReading {
  /** Frames per second in the last window. */
  current: number
  /** Lowest window in the recent history, or since the last reset if that is shorter. */
  lowest: number
}

/** Frames per second for a window: frames counted over the time it really took. */
export function fpsOf(frames: number, elapsedMs: number): number {
  'worklet'
  if (elapsedMs <= 0) return 0
  return Math.round((frames * 1000) / elapsedMs)
}

/**
 * Adds one window's value and keeps only the recent history (newest last).
 * No default parameters here or in any worklet: on the UI thread a default is
 * evaluated before the worklet reads its captured values, so a default that names
 * a module constant throws there (it ran fine in tests on the JS thread).
 */
export function pushFps(history: readonly number[], fps: number): number[] {
  'worklet'
  const max = FPS_HISTORY_WINDOWS
  const next = history.length >= max ? history.slice(history.length - max + 1) : history.slice()
  next.push(fps)
  return next
}

export function readFps(history: readonly number[]): FpsReading | null {
  'worklet'
  if (history.length === 0) return null
  return { current: history[history.length - 1], lowest: Math.min(...history) }
}

/** The counter's line, e.g. "UI 60 / 52" (current / lowest), or "UI --" before the first window. */
export function fpsLabel(name: string, history: readonly number[]): string {
  'worklet'
  const r = readFps(history)
  return r ? `${name} ${r.current} / ${r.lowest}` : `${name} --`
}
