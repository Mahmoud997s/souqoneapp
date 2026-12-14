import React from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { useHomeFeedConfig } from '../hooks/useHomeFeedConfig'
import { useNewAdsCount, NEW_ADS_POLL_MS } from '../hooks/useNewAdsCount'
import { useAuthStore } from '../../../store/authStore'
import { card, httpError, page } from './fixtures'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getConfig: jest.fn(), getNewCount: jest.fn() } }
})

const getFeed = homeFeedApi.getFeed as jest.Mock
const getConfig = homeFeedApi.getConfig as jest.Mock
const getNewCount = homeFeedApi.getNewCount as jest.Mock

let client: QueryClient
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

beforeEach(() => {
  jest.clearAllMocks()
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  client.clear()
  cleanup()
})

const page1 = page([card('1', 'large'), card('2', 'small'), card('3', 'small')], { hasMore: true, nextCursor: 'c1' })
const page2 = page([card('4', 'large')], { hasMore: false, nextCursor: null })

describe('useHomeFeed', () => {
  it('shows the skeleton, then rows from page one', async () => {
    getFeed.mockResolvedValueOnce(page1)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    expect(result.current.isInitialLoading).toBe(true)
    await waitFor(() => expect(result.current.rows).toHaveLength(2))
    expect(result.current.isInitialLoading).toBe(false)
    expect(result.current.since).toBe('2026-12-13T10:00:00.000Z')
    expect(getFeed.mock.calls[0][0]).toMatchObject({ section: 'all', cursor: null })
  })

  it('loads the next page with the cursor, once, and adds the end row at the end', async () => {
    getFeed.mockResolvedValueOnce(page1)
    let release!: () => void
    getFeed.mockImplementationOnce(() => new Promise((r) => (release = () => r(page2))))
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => {
      result.current.loadMore()
    })
    await act(async () => {
      result.current.loadMore()
    })
    expect(getFeed).toHaveBeenCalledTimes(2)
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: 'c1' })

    await act(async () => release())
    await waitFor(() => expect(result.current.rows.map((r) => r.type)).toEqual(['large', 'pair', 'large', 'end']))
    expect(result.current.hasMore).toBe(false)
  })

  it('shows an inline error for a failed later page and retries only on tap', async () => {
    // 400 is not retried, so the error shows at once.
    getFeed.mockResolvedValueOnce(page1).mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(page2)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => result.current.loadMore())
    await waitFor(() => expect(result.current.isMoreError).toBe(true))
    expect(result.current.isInitialError).toBe(false)
    expect(result.current.errorKind).toBe('server')

    await act(async () => result.current.loadMore())
    expect(getFeed).toHaveBeenCalledTimes(2)

    await act(async () => result.current.retryMore())
    await waitFor(() => expect(result.current.isMoreError).toBe(false))
    expect(result.current.rows.at(-1)?.type).toBe('end')
  })

  it('restarts the tab silently from page one when the session is lost', async () => {
    const fresh = page([card('9', 'large')], { sessionId: 's2', hasMore: false })
    getFeed.mockResolvedValueOnce(page1).mockRejectedValueOnce(httpError(410, 'FEED_SESSION_EXPIRED')).mockResolvedValueOnce(fresh)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => result.current.loadMore())
    await waitFor(() => expect(result.current.sessionId).toBe('s2'))
    expect(getFeed.mock.calls[2][0]).toMatchObject({ cursor: null })
    expect(result.current.isMoreError).toBe(false)
    expect(result.current.restartCount).toBe(1)
    expect(result.current.rows.map((r) => r.type)).toEqual(['large', 'end'])
  })

  it('pull to refresh keeps page one on screen and opens a new session', async () => {
    const fresh = page([card('7', 'large')], { sessionId: 's2' })
    getFeed.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2).mockResolvedValueOnce(fresh)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))
    await act(async () => result.current.loadMore())
    await waitFor(() => expect(result.current.hasMore).toBe(false))

    await act(async () => {
      await result.current.refresh()
    })
    expect(getFeed).toHaveBeenCalledTimes(3)
    expect(getFeed.mock.calls[2][0]).toMatchObject({ cursor: null })
    expect(result.current.sessionId).toBe('s2')
    expect(result.current.isRefreshing).toBe(false)
  })

  it('reports a first-load error with its kind, and the disabled flag', async () => {
    getFeed.mockRejectedValueOnce(httpError(429))
    const { result } = await renderHook(() => useHomeFeed({ section: 'cars', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.isInitialError).toBe(true))
    expect(result.current.errorKind).toBe('rate_limited')

    getFeed.mockRejectedValueOnce(httpError(404, 'HOME_FEED_DISABLED'))
    const other = await renderHook(() => useHomeFeed({ section: 'parts', enabled: true }), { wrapper })
    await waitFor(() => expect(other.result.current.isDisabled).toBe(true))
  })

  it('says empty when the tab has nothing', async () => {
    getFeed.mockResolvedValueOnce(page([]))
    const { result } = await renderHook(() => useHomeFeed({ section: 'buses', enabled: true }), { wrapper })
    await waitFor(() => expect(result.current.isEmpty).toBe(true))
  })

  it('makes no call while off, and is off unless the flag is passed', async () => {
    const off = await renderHook(() => useHomeFeed({ section: 'all', enabled: false }), { wrapper })
    const unset = await renderHook(() => useHomeFeed({ section: 'cars', location: { wilayaId: 3 } }), { wrapper })
    expect(off.result.current.isInitialLoading).toBe(false)
    expect(unset.result.current.isInitialLoading).toBe(false)
    expect(getFeed).not.toHaveBeenCalled()
  })

  it('keeps each tab apart in the cache', async () => {
    getFeed.mockResolvedValueOnce(page1).mockResolvedValueOnce(page([card('5', 'large', 'PART')], { section: 'parts' }))
    const all = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    const parts = await renderHook(() => useHomeFeed({ section: 'parts', enabled: true }), { wrapper })
    await waitFor(() => expect(parts.result.current.rows).toHaveLength(2))
    expect(all.result.current.rows).toHaveLength(2)
    expect(getFeed).toHaveBeenCalledTimes(2)
  })
})

describe('useHomeFeedConfig', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
  })

  it('until the server answers, draws the home it chose last time, but stays off for every call', async () => {
    getConfig.mockResolvedValueOnce({ enabled: true })
    const first = await renderHook(() => useHomeFeedConfig(), { wrapper })
    await waitFor(() => expect(first.result.current.enabled).toBe(true))
    await first.unmount()

    // Next open: the answer is held, so only the phone's copy speaks.
    client.clear()
    let answer: (v: { enabled: boolean }) => void = () => {}
    getConfig.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
    const next = await renderHook(() => useHomeFeedConfig(), { wrapper })
    await waitFor(() => expect(next.result.current.showNewHome).toBe(true))
    expect(next.result.current.enabled).toBe(false)

    // The server now says off: the old home, and it is remembered for next time.
    await act(async () => answer({ enabled: false }))
    await waitFor(() => expect(next.result.current).toEqual({ enabled: false, isSettled: true, showNewHome: false }))
    await next.unmount()

    client.clear()
    getConfig.mockImplementationOnce(() => new Promise(() => {}))
    const later = await renderHook(() => useHomeFeedConfig(), { wrapper })
    await waitFor(() => expect(later.result.current.isSettled).toBe(false))
    expect(later.result.current.showNewHome).toBe(false)
  })

  it('is off until the server says on, and off when the call fails', async () => {
    // Hold the answer until after the first look, so "off while waiting" is checked for real.
    let answer: (v: { enabled: boolean }) => void = () => {}
    getConfig.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve }))
    const on = await renderHook(() => useHomeFeedConfig(), { wrapper })
    expect(on.result.current).toEqual({ enabled: false, isSettled: false, showNewHome: false })
    await act(async () => answer({ enabled: true }))
    await waitFor(() => expect(on.result.current).toEqual({ enabled: true, isSettled: true, showNewHome: true }))

    client.clear()
    getConfig.mockRejectedValue(httpError(503))
    const off = await renderHook(() => useHomeFeedConfig(), { wrapper })
    await waitFor(() => expect(off.result.current.isSettled).toBe(true), { timeout: 4000 })
    expect(off.result.current.enabled).toBe(false)
  })
})

describe('useNewAdsCount', () => {
  beforeEach(() => {
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })
  })

  it('asks nothing without since or while off', async () => {
    await renderHook(() => useNewAdsCount({ section: 'all', since: null, enabled: true }), { wrapper })
    await renderHook(() => useNewAdsCount({ section: 'all', since: 'x', enabled: false }), { wrapper })
    expect(getNewCount).not.toHaveBeenCalled()
  })

  it('reads the count, then asks again every minute', async () => {
    jest.useFakeTimers()
    try {
      getNewCount.mockResolvedValueOnce({ count: 2, capped: false, checkedAt: 'a' }).mockResolvedValueOnce({ count: 5, capped: true, checkedAt: 'b' })
      const { result } = await renderHook(() => useNewAdsCount({ section: 'cars', since: 'T0', enabled: true }), { wrapper })
      await waitFor(() => expect(result.current.count).toBe(2))
      expect(getNewCount).toHaveBeenCalledWith('cars', 'T0', expect.anything())

      await act(async () => {
        jest.advanceTimersByTime(NEW_ADS_POLL_MS)
      })
      await waitFor(() => expect(result.current).toEqual({ count: 5, capped: true }))
    } finally {
      jest.useRealTimers()
    }
  })
})

describe('homeFeedRetry while offline', () => {
  it('does not retry a network error while offline, and does once online', () => {
    const { homeFeedRetry } = require('../hooks/useHomeFeed')
    const { onlineManager: om } = require('@tanstack/react-query')
    const netErr = Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })
    om.setOnline(false)
    expect(homeFeedRetry(0, netErr)).toBe(false)
    om.setOnline(true)
    expect(homeFeedRetry(0, netErr)).toBe(true)
  })
})
