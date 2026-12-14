import React from 'react'
import { act, fireEvent, render } from '@testing-library/react-native'
import { FPS_HISTORY_WINDOWS, fpsLabel, fpsOf, pushFps, readFps } from '../fpsWindows'
import { canShowPerfHud, parsePerfHudUsers } from '../perfHudAccess'
import { PerfFpsOverlay } from '../PerfFpsOverlay'

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
jest.mock('react-native-reanimated', () => {
  const base = jest.requireActual('react-native-reanimated/mock')
  return { ...base, useFrameCallback: jest.fn() }
})

describe('fps windows', () => {
  it('counts frames over the real time of the window', () => {
    expect(fpsOf(30, 500)).toBe(60)
    expect(fpsOf(12, 600)).toBe(20)
    expect(fpsOf(5, 0)).toBe(0)
  })

  it('keeps only the recent windows and reports the lowest of them', () => {
    let h: number[] = []
    h = pushFps(h, 20)
    for (let i = 0; i < FPS_HISTORY_WINDOWS; i++) h = pushFps(h, 60)
    expect(h).toHaveLength(FPS_HISTORY_WINDOWS)
    expect(readFps(h)).toEqual({ current: 60, lowest: 60 })
    h = pushFps(h, 41)
    expect(readFps(h)).toEqual({ current: 41, lowest: 41 })
    expect(readFps([])).toBeNull()
  })

  it('writes the line the counter shows', () => {
    expect(fpsLabel('UI', [])).toBe('UI --')
    expect(fpsLabel('UI', [58, 41, 60])).toBe('UI 60 / 41')
  })
})

describe('who sees the counter', () => {
  it('reads a comma separated list and ignores blanks', () => {
    expect(parsePerfHudUsers(undefined)).toEqual([])
    expect(parsePerfHudUsers('')).toEqual([])
    expect(parsePerfHudUsers(' a , ,b ')).toEqual(['a', 'b'])
  })

  it('shows only for a listed account that the server put on the new home', () => {
    expect(canShowPerfHud('a', true, ['a'])).toBe(true)
    expect(canShowPerfHud('a', false, ['a'])).toBe(false)
    expect(canShowPerfHud('b', true, ['a'])).toBe(false)
    expect(canShowPerfHud(null, true, ['a'])).toBe(false)
    expect(canShowPerfHud('a', true, [])).toBe(false)
  })

  it('is off for everyone when the build names no one', () => {
    // The test build sets no EXPO_PUBLIC_PERF_HUD_USERS.
    expect(canShowPerfHud('a', true)).toBe(false)
  })
})

describe('PerfFpsOverlay', () => {
  it('shows JS frames after a window and resets on tap', async () => {
    jest.useFakeTimers()
    const ui = await render(<PerfFpsOverlay />)
    // The UI line is a read-only field written on the UI thread, not by React.
    expect(ui.getByTestId('perf-fps-ui').props.editable).toBe(false)
    expect(ui.getByTestId('perf-fps-ui').props.defaultValue).toBe('UI --')
    expect(ui.getByTestId('perf-fps-js').props.children).toBe('JS --')
    await act(async () => {
      jest.advanceTimersByTime(1200)
    })
    expect(ui.getByTestId('perf-fps-js').props.children).toMatch(/^JS \d+ \/ \d+$/)
    await act(async () => {
      fireEvent.press(ui.getByTestId('perf-fps-overlay'))
    })
    expect(ui.getByTestId('perf-fps-js').props.children).toBe('JS --')
    await ui.unmount()
    jest.useRealTimers()
  })
})
