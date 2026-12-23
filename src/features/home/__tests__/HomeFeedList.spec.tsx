import React from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState, Text } from 'react-native'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { HomeFeedList, type HomeFeedListHandle } from '../components/HomeFeedList'
import { useHomeRemovedStore } from '../../../store/homeRemovedStore'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { useAuthStore } from '../../../store/authStore'
import { card, httpError, page } from './fixtures'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getConfig: jest.fn(), getNewCount: jest.fn() } }
})

jest.mock('../components/HomeFeedCard', () => {
  const { Text: T } = require('react-native')
  return {
    HomeFeedCard: ({ entityType, id }: any) => <T testID={`card-${entityType}:${id}`}>{id}</T>,
    mapHomeCard: (_type: string, c: any) => c,
  }
})

jest.mock('../events/feedEventsQueue', () => ({ trackFeedEvent: jest.fn() }))

jest.mock('../../../components/ui/SupportHelpButton', () => {
  const { Text: T } = require('react-native')
  return { SupportHelpButton: () => <T testID="support-button">support</T> }
})

// The list's scroll handler runs on the UI thread; here it runs straight on
// the test's scroll events. `phase` picks the drag / momentum callbacks.
jest.mock('react-native-reanimated', () => {
  const base = jest.requireActual('react-native-reanimated/mock')
  return {
    ...base,
    useReducedMotion: jest.fn(() => false),
    useAnimatedScrollHandler: (h: any) => (e: any) => {
      const ev = e?.nativeEvent ?? e
      const phase = ev?.phase
      if (phase === 'beginDrag') h.onBeginDrag?.(ev)
      else if (phase === 'endDrag') h.onEndDrag?.(ev)
      else if (phase === 'momentumBegin') h.onMomentumBegin?.(ev)
      else if (phase === 'momentumEnd') h.onMomentumEnd?.(ev)
      else h.onScroll?.(ev)
    },
  }
})

const mockScrollToOffset = jest.fn()
let mockListProps: any = null
jest.mock('@shopify/flash-list', () => {
  const R = require('react')
  const { View } = require('react-native')
  const FlashList = R.forwardRef((props: any, ref: any) => {
    // Each row is 200 tall from the top of a 1000 tall window, so the first five rows show.
    R.useImperativeHandle(ref, () => ({
      scrollToOffset: mockScrollToOffset,
      getWindowSize: () => ({ width: 400, height: 1000 }),
      getAbsoluteLastScrollOffset: () => 0,
      getFirstItemOffset: () => 0,
      computeVisibleIndices: () => ({ startIndex: 0, endIndex: (mockListProps?.data?.length ?? 1) - 1 }),
      getLayout: (i: number) => ({ x: 0, y: i * 200, width: 400, height: 200 }),
    }))
    mockListProps = props
    const { data, renderItem, ListHeaderComponent, ListEmptyComponent, ListFooterComponent, onScroll } = props
    return (
      <View testID="flash-list" onScroll={onScroll}>
        {ListHeaderComponent}
        {data?.length ? data.map((item: any, index: number) => <View key={item.key}>{renderItem({ item, index })}</View>) : ListEmptyComponent}
        {ListFooterComponent}
      </View>
    )
  })
  return { FlashList }
})

// The new-listings check runs only while the app is in front.
Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })

const trackFeedEvent = jest.requireMock('../events/feedEventsQueue').trackFeedEvent as jest.Mock
const getFeed = homeFeedApi.getFeed as jest.Mock
const getNewCount = homeFeedApi.getNewCount as jest.Mock

let client: QueryClient

async function renderList(over: Partial<React.ComponentProps<typeof HomeFeedList>> = {}, ref?: React.Ref<HomeFeedListHandle>) {
  const props = {
    section: 'all' as const,
    flagOn: true,
    focused: true,
    onAddListing: jest.fn(),
    onSignIn: jest.fn(),
    ...over,
  }
  const utils = await render(
    <QueryClientProvider client={client}>
      <HomeFeedList ref={ref} {...props} />
    </QueryClientProvider>,
  )
  return { ...utils, props }
}

const scrollEnd = (el: any) =>
  fireEvent.scroll(el, { nativeEvent: { contentOffset: { y: 700 }, layoutMeasurement: { height: 400 }, contentSize: { height: 1000 } } })

beforeEach(async () => {
  // P11: no copy of page one from an earlier test.
  await AsyncStorage.clear()
  jest.clearAllMocks()
  // Drop queued once-answers a test left unused, so they never leak into the next.
  getFeed.mockReset()
  getNewCount.mockReset()
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
  useHomeRemovedStore.getState().clear()
  onlineManager.setOnline(true)
  getNewCount.mockResolvedValue({ count: 0, capped: false, checkedAt: 'x' })
  // Same as the app's client (src/api/queryClient.ts): calls are made even
  // when offline, so a lost connection shows as an error the list can retry.
  client = new QueryClient({ defaultOptions: { queries: { retry: false, networkMode: 'always' } } })
})

afterEach(async () => {
  // cleanup is async here, like render: wait for it, or it unmounts the next test's tree.
  await cleanup()
  onlineManager.setOnline(true)
  client.clear()
})

const p1 = page([card('1', 'large'), card('2', 'small'), card('3', 'small')], { hasMore: true, nextCursor: 'c1' })
const p2 = page([card('4', 'large')], { hasMore: false })

describe('HomeFeedList states', () => {
  it('1: skeleton first, then the cards', async () => {
    getFeed.mockResolvedValueOnce(p1)
    const ui = await renderList()
    expect(ui.getByTestId('home-feed-skeleton')).toBeTruthy()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(ui.getByTestId('card-CAR:3')).toBeTruthy()
    expect(ui.queryByTestId('home-feed-skeleton')).toBeNull()
  })

  it('makes no call of any kind while the flag is off', async () => {
    await renderList({ flagOn: false })
    await act(async () => {})
    expect(getFeed).not.toHaveBeenCalled()
    expect(getNewCount).not.toHaveBeenCalled()
  })

  it('3 + 9: loads more past 60%, then shows the end with support and back to top', async () => {
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await scrollEnd(ui.getByTestId('flash-list'))
    await waitFor(() => expect(ui.getByTestId('home-feed-end')).toBeTruthy())
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: 'c1' })
    expect(ui.getByText(HOME_FEED_TEXTS.end)).toBeTruthy()
    expect(ui.getByTestId('support-button')).toBeTruthy()
    await fireEvent.press(ui.getByTestId('home-feed-back-to-top'))
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
  })

  it('4: first-open error with a retry', async () => {
    getFeed.mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('home-feed-error-server')).toBeTruthy())
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.retry))
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
  })

  it('5: inline error for a later page, and its retry', async () => {
    getFeed.mockResolvedValueOnce(p1).mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await scrollEnd(ui.getByTestId('flash-list'))
    await waitFor(() => expect(ui.getByTestId('home-feed-more-error')).toBeTruthy())
    expect(ui.getByTestId('card-CAR:1')).toBeTruthy()
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.retry))
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
  })

  it('6: offline bar over the loaded cards, and a retry when the net returns', async () => {
    getFeed.mockResolvedValueOnce(p1).mockRejectedValueOnce(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await act(async () => onlineManager.setOnline(false))
    expect(ui.getByTestId('home-feed-offline')).toBeTruthy()
    await scrollEnd(ui.getByTestId('flash-list'))
    await waitFor(() => expect(ui.getByTestId('home-feed-more-error')).toBeTruthy())
    await act(async () => onlineManager.setOnline(true))
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    expect(ui.queryByTestId('home-feed-offline')).toBeNull()
  })

  it('8: empty tab with add listing', async () => {
    getFeed.mockResolvedValueOnce(page([], { section: 'parts' }))
    const ui = await renderList({ section: 'parts' })
    await waitFor(() => expect(ui.getByTestId('home-feed-empty-parts')).toBeTruthy())
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.addListing))
    expect(ui.props.onAddListing).toHaveBeenCalled()
  })

  it('10: new listings pill refreshes from the top', async () => {
    getFeed.mockResolvedValue(p2)
    getNewCount.mockResolvedValue({ count: 4, capped: false, checkedAt: 'x' })
    const ui = await renderList()
    await waitFor(() => expect(ui.getByText(HOME_FEED_TEXTS.newAds(4, false))).toBeTruthy())
    await fireEvent.press(ui.getByTestId('home-new-ads-pill'))
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: null })
  })

  it('counts a card seen when half of it was on screen for a second, once per session (plan 6.4)', async () => {
    getFeed.mockResolvedValueOnce(p1)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    // Nothing is read while the list scrolls: no per-frame viewability on the list.
    expect(mockListProps.viewabilityConfig).toBeUndefined()
    expect(mockListProps.onViewableItemsChanged).toBeUndefined()
    // Read a second after the rows arrive with the list still.
    await waitFor(() => expect(trackFeedEvent).toHaveBeenCalledTimes(3), { timeout: 3000 })
    expect(trackFeedEvent.mock.calls.map((c) => [c[0].entityId, c[0].position, c[0].source])).toEqual([
      ['1', 0, 'home'],
      ['2', 1, 'home'],
      ['3', 2, 'home'],
    ])
    expect(trackFeedEvent.mock.calls[0][0]).toMatchObject({ type: 'impression', sessionId: p1.sessionId })
  })

  it('11: a removed listing drops out at once', async () => {
    getFeed.mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await act(async () => useHomeRemovedStore.getState().markRemoved('CAR:4'))
    expect(ui.queryByTestId('card-CAR:4')).toBeNull()
  })

  it('12: a guest at the limit is asked to sign in', async () => {
    getFeed.mockResolvedValueOnce(p1).mockRejectedValueOnce(httpError(429))
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await scrollEnd(ui.getByTestId('flash-list'))
    await waitFor(() => expect(ui.getByTestId('home-feed-guest-limit')).toBeTruthy())
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.signIn))
    expect(ui.props.onSignIn).toHaveBeenCalled()
  })

  it('13: each section keeps its scroll; a first visit starts where firstOffsetFor says', async () => {
    getFeed.mockResolvedValue(p2)
    const firstOffsetFor = jest.fn(() => 133)
    // The screen owns the scroll value and passes the same one every render.
    const scrollY = { value: 0 } as any
    const ui = await renderList({ firstOffsetFor, scrollY })
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await fireEvent.scroll(ui.getByTestId('flash-list'), {
      nativeEvent: { contentOffset: { y: 300 }, layoutMeasurement: { height: 400 }, contentSize: { height: 5000 } },
    })
    const rerender = async (section: 'all' | 'cars') =>
      ui.rerender(
        <QueryClientProvider client={client}>
          <HomeFeedList {...ui.props} section={section} firstOffsetFor={firstOffsetFor} scrollY={scrollY} />
        </QueryClientProvider>,
      )
    await rerender('cars')
    expect(firstOffsetFor).toHaveBeenCalledWith(300)
    await waitFor(() => expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 133, animated: false }))
    await rerender('all')
    await waitFor(() => expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 300, animated: false }))
    expect(firstOffsetFor).toHaveBeenCalledTimes(1)
  })

  it('rests the header open or closed 160ms after the page stops half way', async () => {
    const wait = (ms: number) => act(async () => new Promise((r) => setTimeout(r, ms)))
    getFeed.mockResolvedValue(p2)
    const scrollY = { value: 0 } as any
    const ui = await renderList({ settleHeader: true, scrollY })
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    const list = ui.getByTestId('flash-list')
    const at = (y: number, phase?: string) =>
      fireEvent.scroll(list, {
        nativeEvent: { phase, contentOffset: { y }, layoutMeasurement: { height: 400 }, contentSize: { height: 5000 } },
      })

    await at(60)
    await at(60, 'endDrag')
    mockScrollToOffset.mockClear()
    await wait(80)
    expect(mockScrollToOffset).not.toHaveBeenCalled()
    await wait(120)
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 90, animated: true })

    // Stopped near the top: back open.
    await at(30)
    await at(30, 'momentumEnd')
    mockScrollToOffset.mockClear()
    await wait(200)
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })

    // A new drag before the delay cancels the rest point.
    await at(50)
    await at(50, 'endDrag')
    await at(50, 'beginDrag')
    mockScrollToOffset.mockClear()
    await wait(200)
    expect(mockScrollToOffset).not.toHaveBeenCalled()
  })

  it('never moves the page by itself with reduced motion', async () => {
    getFeed.mockResolvedValue(p2)
    const ui = await renderList({ settleHeader: false, scrollY: { value: 0 } as any })
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await fireEvent.scroll(ui.getByTestId('flash-list'), {
      nativeEvent: { phase: 'momentumEnd', contentOffset: { y: 60 }, layoutMeasurement: { height: 400 }, contentSize: { height: 5000 } },
    })
    mockScrollToOffset.mockClear()
    await act(async () => new Promise((r) => setTimeout(r, 200)))
    expect(mockScrollToOffset).not.toHaveBeenCalled()
  })

  it('14: the home tab tap goes to the top with a fresh session', async () => {
    getFeed.mockResolvedValue(p2)
    const ref = React.createRef<HomeFeedListHandle>()
    const ui = await renderList({}, ref)
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await act(async () => ref.current?.scrollToTopAndRefresh())
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
  })
})

describe('text table', () => {
  it('has an empty text for every tab and an error text for every kind', () => {
    for (const k of ['all', 'cars', 'buses', 'equipment', 'parts', 'services', 'operators'] as const) {
      expect(HOME_FEED_TEXTS.empty[k].title.length).toBeGreaterThan(0)
    }
    for (const k of ['network', 'server', 'rate_limited', 'disabled'] as const) {
      expect(HOME_FEED_TEXTS.error[k].title.length).toBeGreaterThan(0)
    }
    expect(HOME_FEED_TEXTS.newAds(1, false)).toBe('إعلان جديد')
    expect(HOME_FEED_TEXTS.newAds(99, true)).toBe('+99 إعلانات جديدة')
    expect(<Text />).toBeTruthy()
  })
})
