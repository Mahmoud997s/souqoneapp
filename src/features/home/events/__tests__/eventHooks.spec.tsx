import React from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { act, render, renderHook } from '@testing-library/react-native'
import { trackFeedEvent, flushFeedEvents, forgetFeedEventsOf, saveFeedEvents, setFeedEventsOwner } from '../feedEventsQueue'
import { useAuthStore } from '../../../../store/authStore'
import { useListingViewEvents } from '../useListingViewEvents'
import { HomeFeedEventsPump } from '../HomeFeedEventsPump'
import { HomeImpressionsContext, SLIDER_SETTLE_MS, useSliderImpressions } from '../useSliderImpressions'
import type { HomeImpressionTracker, ImpressionEntry } from '../homeImpressions'

jest.mock('../feedEventsQueue', () => ({
  trackFeedEvent: jest.fn(),
  flushFeedEvents: jest.fn(() => Promise.resolve()),
  saveFeedEvents: jest.fn(() => Promise.resolve()),
  setFeedEventsOwner: jest.fn(),
  forgetFeedEventsOf: jest.fn(() => Promise.resolve()),
}))

const mockConfig = { enabled: false, isOff: false }
jest.mock('../../hooks/useHomeFeedConfig', () => ({ useHomeFeedConfig: () => mockConfig }))

let mockParams: Record<string, unknown> = {}
jest.mock('expo-router', () => {
  const { useEffect } = require('react')
  return {
    useLocalSearchParams: () => mockParams,
    // Focus is the mount here: the page is in front while it is shown.
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  }
})

const track = trackFeedEvent as jest.Mock
let appListeners: ((s: AppStateStatus) => void)[] = []

beforeEach(() => {
  jest.clearAllMocks()
  jest.useFakeTimers()
  mockParams = {}
  Object.assign(mockConfig, { enabled: false, isOff: false })
  useAuthStore.setState({ user: { id: '1' } as ReturnType<typeof useAuthStore.getState>['user'] })
  appListeners = []
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, fn) => {
    appListeners.push(fn as (s: AppStateStatus) => void)
    return { remove: () => (appListeners = appListeners.filter((l) => l !== fn)) } as never
  })
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

const setAppState = (state: AppStateStatus) => act(() => appListeners.forEach((l) => l(state)))

describe('listing page events', () => {
  it('sends open_detail once, from the home strip it was opened from', async () => {
    mockParams = { id: 'c1', via: 'home_strip' }
    const { rerender } = await renderHook(() => useListingViewEvents('CAR', 'c1'))
    await rerender({})
    expect(track).toHaveBeenCalledTimes(1)
    expect(track).toHaveBeenCalledWith({ type: 'open_detail', entityType: 'CAR', entityId: 'c1', source: 'home_strip' })
  })

  it('says other for a page opened anywhere but the home', async () => {
    mockParams = { id: 'p1' }
    await renderHook(() => useListingViewEvents('PART', 'p1'))
    expect(track).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_detail', source: 'other' }))
  })

  it('sends dwell on leaving after 10 seconds or more, and nothing sooner', async () => {
    const short = await renderHook(() => useListingViewEvents('BUS', 'b1'))
    jest.advanceTimersByTime(9_000)
    await short.unmount()
    expect(track).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'dwell' }))

    const long = await renderHook(() => useListingViewEvents('BUS', 'b2'))
    jest.advanceTimersByTime(12_000)
    await long.unmount()
    expect(track).toHaveBeenCalledWith({ type: 'dwell', entityType: 'BUS', entityId: 'b2', dwellMs: 12_000 })
  })

  it('does not count time with the app in the background', async () => {
    const page = await renderHook(() => useListingViewEvents('SERVICE', 's1'))
    jest.advanceTimersByTime(6_000)
    await setAppState('background')
    jest.advanceTimersByTime(60_000)
    await setAppState('active')
    jest.advanceTimersByTime(3_000)
    await page.unmount()
    expect(track).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'dwell' }))
  })

  it('sends nothing without an id', async () => {
    const page = await renderHook(() => useListingViewEvents('CAR', undefined))
    jest.advanceTimersByTime(20_000)
    await page.unmount()
    expect(track).not.toHaveBeenCalled()
  })
})

describe('events pump', () => {
  it('gives the queue to the viewer, sends every 10 seconds, and sends then saves on background', async () => {
    mockConfig.enabled = true
    const view = await render(<HomeFeedEventsPump />)
    expect(setFeedEventsOwner).toHaveBeenCalledWith('u:1')
    jest.advanceTimersByTime(10_000)
    expect(flushFeedEvents).toHaveBeenCalledTimes(1)

    await setAppState('background')
    expect(flushFeedEvents).toHaveBeenLastCalledWith(5)
    await act(async () => {})
    expect(saveFeedEvents).toHaveBeenCalled()
    jest.advanceTimersByTime(30_000)
    expect(flushFeedEvents).toHaveBeenCalledTimes(2)

    expect(forgetFeedEventsOf).not.toHaveBeenCalled()

    Object.assign(mockConfig, { enabled: false, isOff: true })
    await view.rerender(<HomeFeedEventsPump />)
    expect(setFeedEventsOwner).toHaveBeenLastCalledWith(null)
    expect(forgetFeedEventsOf).toHaveBeenCalledWith('u:1')
    jest.advanceTimersByTime(30_000)
    expect(flushFeedEvents).toHaveBeenCalledTimes(2)
  })

  it('collects, sends and deletes nothing until the server answers', async () => {
    await render(<HomeFeedEventsPump />)
    expect(setFeedEventsOwner).toHaveBeenCalledWith(null)
    jest.advanceTimersByTime(30_000)
    expect(flushFeedEvents).not.toHaveBeenCalled()
    expect(forgetFeedEventsOf).not.toHaveBeenCalled()
  })
})

describe('slider impressions', () => {
  const entries: ImpressionEntry[] = [
    { entityType: 'SERVICE', id: 'a', position: 0, source: 'home_strip' },
    { entityType: 'SERVICE', id: 'b', position: 1, source: 'home_strip' },
    { entityType: 'SERVICE', id: 'c', position: 2, source: 'home_strip' },
  ]
  const node = (x: number, w = 150) => ({ measureInWindow: (cb: (x: number, y: number, w: number) => void) => cb(x, 0, w) })

  it('reports the cards half on screen a second after the slider stops', async () => {
    const tracker = { setSliderCards: jest.fn() } as unknown as HomeImpressionTracker & { setSliderCards: jest.Mock }
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <HomeImpressionsContext.Provider value={{ tracker, positions: new Map() }}>{children}</HomeImpressionsContext.Provider>
    )
    const { result } = await renderHook(() => useSliderImpressions('s1', entries), { wrapper })
    // a is fully in, b is half in, c is past the screen's edge.
    const width = require('react-native').Dimensions.get('window').width as number
    result.current.cardRef(0)(node(10) as never)
    result.current.cardRef(1)(node(width - 75) as never)
    result.current.cardRef(2)(node(width + 10) as never)

    jest.advanceTimersByTime(SLIDER_SETTLE_MS - 1)
    expect(tracker.setSliderCards).not.toHaveBeenCalled()
    jest.advanceTimersByTime(1)
    expect(tracker.setSliderCards).toHaveBeenCalledWith('s1', [entries[0], entries[1]])

    await act(() => result.current.scrollHandlers?.onScrollEndDrag())
    await act(() => result.current.scrollHandlers?.onScrollBeginDrag())
    jest.advanceTimersByTime(SLIDER_SETTLE_MS * 2)
    expect(tracker.setSliderCards).toHaveBeenCalledTimes(1)
  })

  it('does nothing outside a tracked feed', async () => {
    const { result } = await renderHook(() => useSliderImpressions('s1', entries))
    expect(result.current.scrollHandlers).toBeUndefined()
  })
})
