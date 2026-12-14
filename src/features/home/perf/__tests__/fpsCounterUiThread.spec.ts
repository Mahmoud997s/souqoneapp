/**
 * The FPS counter's worklets, run as the UI thread runs them: from the code the
 * phone gets, with only the values each one captured. Before Dec 14 pushFps read
 * FPS_HISTORY_WINDOWS in a default parameter, which threw a ReferenceError on the
 * phone on the first full window and stopped every UI animation in the app.
 */
import { asUiWorklet, compileWorklets, workletContaining, workletNamed } from '../../../../__tests__/architecture/workletUiRuntime'
import { FPS_HISTORY_WINDOWS, FPS_WINDOW_MS } from '../fpsWindows'

const lib = compileWorklets('src/features/home/perf/fpsWindows.ts')
const fpsOf = asUiWorklet<[number, number], number>(workletNamed(lib, 'fpsOf'), {})
const pushFps = asUiWorklet<[number[], number], number[]>(workletNamed(lib, 'pushFps'), { FPS_HISTORY_WINDOWS })
const readFps = asUiWorklet<[number[]], { current: number; lowest: number } | null>(workletNamed(lib, 'readFps'), {})
const fpsLabel = asUiWorklet<[string, number[]], string>(workletNamed(lib, 'fpsLabel'), { readFps })

const overlay = compileWorklets('src/features/home/perf/PerfFpsOverlay.tsx')

describe('FPS counter on the UI thread', () => {
  it('pushFps runs with only what it captured and keeps the recent windows', () => {
    let h: number[] = []
    for (let i = 0; i < FPS_HISTORY_WINDOWS + 3; i++) h = pushFps(h, 60 - i)
    expect(h).toHaveLength(FPS_HISTORY_WINDOWS)
    expect(h[h.length - 1]).toBe(60 - (FPS_HISTORY_WINDOWS + 2))
  })

  it('the label reads the windows', () => {
    expect(fpsLabel('UI', [])).toBe('UI --')
    expect(fpsLabel('UI', pushFps(pushFps([], 41), 60))).toBe('UI 60 / 41')
  })

  it('the frame callback counts windows and writes the history', () => {
    const sv = <T>(value: T) => ({ value })
    const state = { uiHistory: sv<number[]>([]), uiFrames: sv(0), uiStart: sv(-1), uiFailed: sv(false) }
    const frame = asUiWorklet<[{ timestamp: number }], void>(workletContaining(overlay, 'uiFrames.value+=1'), {
      ...state,
      FPS_WINDOW_MS,
      pushFps,
      fpsOf,
    })
    // 2 seconds at 60 frames a second.
    for (let t = 0; t <= 2000; t += 1000 / 60) frame({ timestamp: t })
    expect(state.uiFailed.value).toBe(false)
    expect(state.uiHistory.value.length).toBeGreaterThanOrEqual(3)
    expect(readFps(state.uiHistory.value)?.current).toBeGreaterThanOrEqual(58)
  })

  it('an error inside the counter stops only the counter, never the frame queue', () => {
    const sv = <T>(value: T) => ({ value })
    const state = { uiHistory: sv<number[]>([]), uiFrames: sv(0), uiStart: sv(-1), uiFailed: sv(false) }
    const broken = () => {
      throw new ReferenceError('boom')
    }
    const frame = asUiWorklet<[{ timestamp: number }], void>(workletContaining(overlay, 'uiFrames.value+=1'), {
      ...state,
      FPS_WINDOW_MS,
      pushFps: broken,
      fpsOf,
    })
    expect(() => {
      for (let t = 0; t <= 1000; t += 1000 / 60) frame({ timestamp: t })
    }).not.toThrow()
    expect(state.uiFailed.value).toBe(true)

    const label = asUiWorklet<[], { text: string }>(workletContaining(overlay, 'UI_FAILED_LABEL'), {
      ...state,
      UI_FAILED_LABEL: 'UI !',
      fpsLabel: broken,
    })
    expect(label().text).toBe('UI !')
  })
})
