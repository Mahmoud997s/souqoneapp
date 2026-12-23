import React from 'react'
import { AppState } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native'
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { HomeFeedContractError } from '../api/parseHomeFeed'
import { homeFeedRetry } from '../hooks/homeFirstPage'
import type { HomePlace } from '../hooks/homeFirstPage'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { HOME_FEED_MAX_PAGES, nextMoreParam, previousMoreParam } from '../hooks/useHomeMorePages'
import type { HomeRow } from '../utils/buildHomeRows'
import { homeFeedSnapshotKey, saveHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { useNewAdsCount, NEW_ADS_POLL_MS } from '../hooks/useNewAdsCount'
import { useAuthStore } from '../../../store/authStore'
import { card, HERE, httpError, page, PLACE_UNKNOWN } from './fixtures'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() } }
})

const getFeed = jest.mocked(homeFeedApi.getFeed)
const getNewCount = jest.mocked(homeFeedApi.getNewCount)

let client: QueryClient
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

beforeEach(async () => {
  // P11: no copy of page one from an earlier test.
  await AsyncStorage.clear()
  jest.clearAllMocks()
  useAuthStore.setState({ isLoggedIn: false, user: null })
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
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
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
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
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
    await waitFor(() => expect(result.current.rows.map((r) => r.type)).toEqual(['large', 'pair', 'large']))
    expect(result.current.hasMore).toBe(false)
  })

  it('shows an inline error for a failed later page and retries only on tap', async () => {
    // 400 is not retried, so the error shows at once.
    getFeed.mockResolvedValueOnce(page1).mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(page2)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => result.current.loadMore())
    await waitFor(() => expect(result.current.isMoreError).toBe(true))
    expect(result.current.isInitialError).toBe(false)
    expect(result.current.errorKind).toBe('server')

    await act(async () => result.current.loadMore())
    expect(getFeed).toHaveBeenCalledTimes(2)

    await act(async () => result.current.retryMore())
    await waitFor(() => expect(result.current.isMoreError).toBe(false))
    expect(result.current.isEnd).toBe(true)
  })

  it('restarts the tab silently from page one when the session is lost', async () => {
    const fresh = page([card('9', 'large')], { sessionId: 's2', hasMore: false })
    getFeed.mockResolvedValueOnce(page1).mockRejectedValueOnce(httpError(410, 'FEED_SESSION_EXPIRED')).mockResolvedValueOnce(fresh)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))

    await act(async () => result.current.loadMore())
    await waitFor(() => expect(result.current.sessionId).toBe('s2'))
    expect(getFeed.mock.calls[2][0]).toMatchObject({ cursor: null })
    expect(result.current.isMoreError).toBe(false)
    expect(result.current.rows.map((r) => r.type)).toEqual(['large'])
  })

  it('pull to refresh keeps page one on screen and opens a new session', async () => {
    const fresh = page([card('7', 'large')], { sessionId: 's2' })
    getFeed.mockResolvedValueOnce(page1).mockResolvedValueOnce(page2).mockResolvedValueOnce(fresh)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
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

  it('reports a first-load error with its kind', async () => {
    getFeed.mockRejectedValueOnce(httpError(429))
    const { result } = await renderHook(() => useHomeFeed({ section: 'cars', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.isInitialError).toBe(true))
    expect(result.current.errorKind).toBe('rate_limited')
  })

  it('stops restarting a session the server keeps refusing, and shows the error', async () => {
    getFeed.mockImplementation(async () => {
      throw httpError(410, 'FEED_SESSION_EXPIRED')
    })
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.isInitialError).toBe(true))
    expect(getFeed).toHaveBeenCalledTimes(3)
    expect(result.current.errorKind).toBe('server')
  })

  it('says empty when the tab has nothing', async () => {
    getFeed.mockResolvedValueOnce(page([]))
    const { result } = await renderHook(() => useHomeFeed({ section: 'buses', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.isEmpty).toBe(true))
  })

  it('asks for nothing until the place is known, showing the skeleton, then asks once for that place', async () => {
    getFeed.mockResolvedValue(page1)
    const { result, rerender } = await renderHook(({ place }: { place: HomePlace }) => useHomeFeed({ section: 'all', place }), {
      wrapper,
      initialProps: { place: PLACE_UNKNOWN },
    })
    await act(async () => {})
    expect(result.current.isInitialLoading).toBe(true)
    expect(getFeed).not.toHaveBeenCalled()

    await rerender({ place: { ready: true, params: { wilayaId: 7 } } })
    await waitFor(() => expect(result.current.rows).toHaveLength(2))
    expect(getFeed.mock.calls.map(([asked]) => asked.location)).toEqual([{ wilayaId: 7 }])
  })

  it('keeps the old place on screen until the new one answers', async () => {
    getFeed.mockResolvedValueOnce(page1)
    const { result, rerender } = await renderHook(({ place }: { place: HomePlace }) => useHomeFeed({ section: 'all', place }), {
      wrapper,
      initialProps: { place: HERE },
    })
    await waitFor(() => expect(result.current.sessionId).toBe('s1'))

    let answer = () => {}
    getFeed.mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve(page([card('9', 'large')], { sessionId: 's9' })))))
    await rerender({ place: { ready: true, params: { wilayaId: 7 } } })
    expect(result.current).toMatchObject({ isPicture: true, isInitialLoading: false, sessionId: null, hasMore: false })
    expect(result.current.rows.map((r) => r.type)).toEqual(['large', 'pair'])

    await act(async () => answer())
    await waitFor(() => expect(result.current.sessionId).toBe('s9'))
    expect(result.current.rows.map((r) => r.key)).toEqual(['CAR:9'])
  })

  it('keeps each tab apart in the cache', async () => {
    getFeed.mockResolvedValueOnce(page1).mockResolvedValueOnce(page([card('5', 'large', 'PART')], { section: 'parts' }))
    const all = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    const parts = await renderHook(() => useHomeFeed({ section: 'parts', place: HERE }), { wrapper })
    await waitFor(() => expect(parts.result.current.rows).toHaveLength(1))
    expect(all.result.current.rows).toHaveLength(2)
    expect(getFeed).toHaveBeenCalledTimes(2)
  })
})

describe('useHomeFeed memory cap (P9)', () => {
  // Page n has two large cards and points to page n+1; 14 pages in all.
  const nth = (n: number) =>
    page([card(`${n}a`, 'large'), card(`${n}b`, 'large')], {
      hasMore: n < 13,
      nextCursor: n < 13 ? `c${n + 1}` : null,
    })
  const byCursor = ({ cursor }: { cursor?: string | null }) => Promise.resolve(nth(cursor ? Number(cursor.slice(1)) : 0))

  // Wait for the page itself, not for the fetching flag: the flag reaches the hook a tick
  // after the call, so it can still read false and let the next call go while this one is
  // in flight, where loadMore drops it.
  const idsOf = (rows: HomeRow[]) => rows.map((r) => (r.type === 'large' ? r.item.id : r.type))

  it('keeps page one and the last 9 pages, lets older ones go behind a gap, and reads them back with their own cursor', async () => {
    getFeed.mockImplementation(byCursor)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.hasMore).toBe(true))
    for (let i = 1; i <= 11; i++) {
      await act(async () => result.current.loadMore())
      await waitFor(() => expect(idsOf(result.current.rows).at(-1)).toBe(`${i}b`))
      await waitFor(() => expect(result.current.isFetchingMore).toBe(false))
    }
    // page one + pages 3..11 in memory: 10 pages, pages 1 and 2 let go
    const ids = result.current.rows.map((r) => (r.type === 'large' ? r.item.id : r.type))
    expect(ids.slice(0, 3)).toEqual(['0a', '0b', 'gap'])
    expect(ids[3]).toBe('3a')
    expect(ids.at(-1)).toBe('11b')
    expect(result.current.rows.filter((r) => r.type === 'large')).toHaveLength(HOME_FEED_MAX_PAGES * 2)
    expect(result.current.droppedItems).toBe(4)

    getFeed.mockClear()
    await act(async () => result.current.loadPrevious())
    await waitFor(() => expect(idsOf(result.current.rows)[3]).toBe('2a'))
    await waitFor(() => expect(result.current.isFetchingPrevious).toBe(false))
    expect(getFeed).toHaveBeenCalledTimes(1)
    expect(getFeed.mock.calls[0][0]).toMatchObject({ cursor: 'c2' })
    // page 2 came back at the top, and the bottom page went instead (still 10 in memory)
    const back = result.current.rows.map((r) => (r.type === 'large' ? r.item.id : r.type))
    expect(back.slice(0, 4)).toEqual(['0a', '0b', 'gap', '2a'])
    expect(back.at(-1)).toBe('10b')
    expect(result.current.droppedItems).toBe(2)

    await act(async () => result.current.loadPrevious())
    await waitFor(() => expect(result.current.rows.some((r) => r.type === 'gap')).toBe(false))
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: 'c1' })
    expect(result.current.droppedItems).toBe(0)
    // page one is never asked again: it would open a new session
    expect(getFeed.mock.calls.every(([a]) => a.cursor !== null)).toBe(true)
  })

  it('chains each page to the one before it, counting the items in between', () => {
    const first = { cursor: 'c1', prev: null, start: 3 }
    const second = nextMoreParam(page([card('1', 'large'), card('2', 'large')], { hasMore: true, nextCursor: 'c2' }), first)
    expect(second).toEqual({ cursor: 'c2', prev: first, start: 5 })
    expect(previousMoreParam(second!)).toBe(first)
    expect(previousMoreParam(first)).toBeUndefined()
    expect(nextMoreParam(page([], { hasMore: false }), first)).toBeUndefined()
  })
})

describe('useHomeFeed saved page one (P11)', () => {
  const saved = page([card('s1', 'large'), card('s2', 'small')], { sessionId: 'old', hasMore: true, nextCursor: 'old-c' })

  it('draws the copy from the last open at once, with no load more and no session, then the fresh page', async () => {
    saveHomeFeedSnapshot('guest', 'all', saved)
    let release!: () => void
    getFeed.mockImplementationOnce(() => new Promise((r) => (release = () => r(page1))))
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.isPicture).toBe(true))
    expect(result.current.rows.map((r) => r.type)).toEqual(['large', 'large'])
    expect(result.current.isEnd).toBe(false)
    expect(result.current.isInitialLoading).toBe(false)
    expect(result.current.sessionId).toBeNull()
    expect(result.current.since).toBeNull()
    expect(result.current.hasMore).toBe(false)
    await act(async () => result.current.loadMore())
    expect(getFeed).toHaveBeenCalledTimes(1)

    await act(async () => release())
    await waitFor(() => expect(result.current.isPicture).toBe(false))
    expect(result.current.sessionId).toBe('s1')
    expect(result.current.rows.map((r) => (r.type === 'large' ? r.item.id : r.type))).toEqual(['1', 'pair'])
  })

  it('keeps showing the copy when the first open fails, and retries on request', async () => {
    saveHomeFeedSnapshot('guest', 'all', saved)
    // 400 is not retried, so the failure shows at once.
    getFeed.mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(page1)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(result.current.isPicture).toBe(true))
    expect(result.current.isInitialError).toBe(false)
    await act(async () => result.current.retry())
    await waitFor(() => expect(result.current.isPicture).toBe(false))
  })

  it('saves page one with no session or cursor, per viewer and tab', async () => {
    getFeed.mockResolvedValueOnce(page1)
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', place: HERE }), { wrapper })
    await waitFor(() => expect(result.current.sessionId).toBe('s1'))
    await waitFor(async () => expect(await AsyncStorage.getItem(homeFeedSnapshotKey('guest', 'all'))).not.toBeNull())
    const copy = JSON.parse((await AsyncStorage.getItem(homeFeedSnapshotKey('guest', 'all')))!)
    expect(copy.page.sessionId).toBeNull()
    expect(copy.page.nextCursor).toBeNull()
    expect(copy.page.items).toHaveLength(3)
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
      getNewCount.mockResolvedValueOnce({ count: 2, capped: false }).mockResolvedValueOnce({ count: 5, capped: true })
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

describe('homeFeedRetry', () => {
  it('does not retry a network error while offline, and does once online', () => {
    const netErr = Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })
    onlineManager.setOnline(false)
    expect(homeFeedRetry(0, netErr)).toBe(false)
    onlineManager.setOnline(true)
    expect(homeFeedRetry(0, netErr)).toBe(true)
  })

  it('does not ask again for an answer that is not the contract', () => {
    expect(homeFeedRetry(0, new HomeFeedContractError('items'))).toBe(false)
  })
})
