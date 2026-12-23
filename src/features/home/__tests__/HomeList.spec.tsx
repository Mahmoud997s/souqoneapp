import React from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState, Dimensions, StyleSheet, Text } from 'react-native'
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { HomeList, type HomeListHandle } from '../components/list/HomeList'
import { useHomeRemovedStore } from '../../../store/homeRemovedStore'
import { HOME_FEED_MAX_PAGES } from '../hooks/useHomeMorePages'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { useAuthStore } from '../../../store/authStore'
import { rememberOwnNewListing, useOwnNewListingStore } from '../store/ownNewListingStore'
import { NavVisibilityProvider, useNavVisibility, type NavVisibility } from '../../../context/NavVisibilityContext'
import { card, HERE, httpError, listing, modules, page, PLACE_UNKNOWN } from './fixtures'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() } }
})

jest.mock('../components/HomeFeedCard', () => {
  const { Text: T } = require('react-native')
  return {
    HomeFeedCard: ({ entityType, id }: any) => <T testID={`card-${entityType}:${id}`}>{id}</T>,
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
  const { useState } = require('react')
  const base = jest.requireActual('react-native-reanimated/mock')
  return {
    ...base,
    // The library's mock makes a new value on every render; the phone keeps one, and reads a derived one live.
    useSharedValue: (initial: unknown) => useState(() => base.useSharedValue(initial))[0],
    useDerivedValue: (read: () => unknown) => ({
      get value() {
        return read()
      },
    }),
    // On the phone a reaction runs when a value it reads changes; here, each time the page is drawn.
    useAnimatedReaction: (read: () => unknown, react: (now: unknown, before: unknown) => void) => react(read(), null),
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
    R.useImperativeHandle(ref, () => ({
      scrollToOffset: mockScrollToOffset,
      getWindowSize: () => ({ width: 400, height: 1000 }),
      getAbsoluteLastScrollOffset: () => 0,
      getFirstItemOffset: () => 0,
      computeVisibleIndices: () => ({ startIndex: 0, endIndex: (mockListProps?.data?.length ?? 1) - 1 }),
      getLayout: (i: number) => (i < 0 ? undefined : { x: 0, y: i * 200, width: 400, height: 200 }),
    }))
    // The real list calls this once its rows are laid out.
    R.useLayoutEffect(() => props.onCommitLayoutEffect?.())
    // The sliders are lists too.
    if (props.ListHeaderComponent) mockListProps = props
    const { data, renderItem, ListHeaderComponent, ListFooterComponent, onScroll } = props
    return (
      <View testID="flash-list" onScroll={onScroll}>
        {ListHeaderComponent}
        {data.map((item: any, index: number) => <View key={item.key}>{renderItem({ item, index })}</View>)}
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
let nav: NavVisibility

function NavProbe() {
  nav = useNavVisibility()
  return null
}

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>
    <NavVisibilityProvider>
      <NavProbe />
      {children}
    </NavVisibilityProvider>
  </QueryClientProvider>
)

async function renderList(over: Partial<React.ComponentProps<typeof HomeList>> = {}, ref?: React.Ref<HomeListHandle>) {
  const props = {
    section: 'all' as const,
    place: HERE,
    focused: true,
    onSelectSection: jest.fn(),
    onServerLocation: jest.fn(),
    onOpenCategory: jest.fn(),
    onAddListing: jest.fn(),
    onSignIn: jest.fn(),
    header: <Text>header</Text>,
    top: <Text>top</Text>,
    ...over,
  }
  const utils = await render(<HomeList ref={ref} {...props} />, { wrapper })
  /** The same list with another tab or place, as the home gives it. */
  const show = (next: Partial<typeof props>) => utils.rerender(<HomeList ref={ref} {...props} {...next} />)
  return { ...utils, props, show }
}

/** The list asks for more when the reader is near its end. */
const reachEnd = () => act(async () => mockListProps.onEndReached())

const scrollTo = (ui: Awaited<ReturnType<typeof renderList>>, y: number) =>
  fireEvent.scroll(ui.getByTestId('flash-list'), {
    nativeEvent: { contentOffset: { y }, layoutMeasurement: { height: 400 }, contentSize: { height: 5000 } },
  })

beforeEach(async () => {
  // P11: no copy of page one from an earlier test.
  await AsyncStorage.clear()
  jest.clearAllMocks()
  // Drop queued once-answers a test left unused, so they never leak into the next.
  getFeed.mockReset()
  getNewCount.mockReset()
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
  useHomeRemovedStore.getState().clear()
  useOwnNewListingStore.getState().forget()
  onlineManager.setOnline(true)
  getNewCount.mockResolvedValue({ count: 0, capped: false })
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

describe('HomeList states', () => {
  it('1: skeleton first, then the cards', async () => {
    let answer = () => {}
    getFeed.mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve(p1))))
    const ui = await renderList()
    expect(ui.getByTestId('home-feed-skeleton')).toBeTruthy()
    await act(async () => answer())
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(ui.getByTestId('card-CAR:3')).toBeTruthy()
    expect(ui.queryByTestId('home-feed-skeleton')).toBeNull()
    expect(ui.props.onServerLocation).toHaveBeenCalledWith(p1.location)
  })

  it('asks for nothing until the place is known', async () => {
    await renderList({ place: PLACE_UNKNOWN })
    await act(async () => {})
    expect(getFeed).not.toHaveBeenCalled()
    expect(getNewCount).not.toHaveBeenCalled()
  })

  it('3 + 9: loads more near the end, 500 points before it, then shows the end with support and back to top', async () => {
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(mockListProps.onEndReachedThreshold * Dimensions.get('window').height).toBeCloseTo(500)
    await reachEnd()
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
    await reachEnd()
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
    await reachEnd()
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
    getNewCount.mockResolvedValue({ count: 4, capped: false })
    const ui = await renderList()
    await waitFor(() => expect(ui.getByText(HOME_FEED_TEXTS.newAds(4, false))).toBeTruthy())
    expect(StyleSheet.flatten(ui.getByTestId('home-new-ads-room').props.style).height).toBe(46)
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
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('home-feed-guest-limit')).toBeTruthy())
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.signIn))
    expect(ui.props.onSignIn).toHaveBeenCalled()
  })

  it('brings back the pages let go at the top once the reader is near them', async () => {
    getFeed.mockImplementation(async ({ cursor }) => {
      const at = Number(cursor ?? 0)
      return page([card(`p${at}`, 'large')], { hasMore: true, nextCursor: String(at + 1) })
    })
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:p0')).toBeTruthy())
    for (let at = 1; at <= HOME_FEED_MAX_PAGES; at += 1) {
      await reachEnd()
      await waitFor(() => expect(ui.getByTestId(`card-CAR:p${at}`)).toBeTruthy())
    }
    expect(ui.queryByTestId('card-CAR:p1')).toBeNull()

    await scrollTo(ui, 5000)
    expect(ui.queryByTestId('card-CAR:p1')).toBeNull()
    await scrollTo(ui, 500)
    await waitFor(() => expect(ui.getByTestId('card-CAR:p1')).toBeTruthy())
  })

  it('14: the home tab goes up to the top, or brings a fresh page when already there', async () => {
    getFeed.mockResolvedValue(p2)
    const ref = React.createRef<HomeListHandle>()
    const ui = await renderList({}, ref)
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())

    await scrollTo(ui, 300)
    await act(async () => ref.current?.goHome())
    expect(mockScrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
    expect(getFeed).toHaveBeenCalledTimes(1)

    await scrollTo(ui, 0)
    await act(async () => ref.current?.goHome())
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
  })
})

describe('the modules above the feed', () => {
  const withModules = page([card('1', 'large')], {
    modules: modules({ quickPicks: [listing('q1')], operators: [listing('o1', 'OPERATOR')], operatorsOnline: 1 }),
  })
  const drawn = (ui: Awaited<ReturnType<typeof renderList>>) => ui.getAllByTestId(/^card-/).map((el) => el.props.testID)

  it('are drawn over the cards of the feed', async () => {
    getFeed.mockResolvedValue(withModules)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(drawn(ui)).toEqual(['card-CAR:q1', 'card-OPERATOR:o1', 'card-CAR:1'])
  })

  it('leave out the listing the user just published, which stands over them', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: 'me' } } as any)
    rememberOwnNewListing('CAR', { data: { id: 'q1', title: 'mine' } }, 'me')
    getFeed.mockResolvedValue(withModules)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(drawn(ui)).toEqual(['card-CAR:q1', 'card-OPERATOR:o1', 'card-CAR:1'])
    expect(ui.getByTestId('home-row-own')).toContainElement(ui.getByTestId('card-CAR:q1'))
  })

  it.each([
    ['is empty', () => getFeed.mockResolvedValueOnce(page([], { section: 'parts' })), 'home-feed-empty-parts'],
    ['fails', () => getFeed.mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')), 'home-feed-error-server'],
  ])('stay when a tab %s, with its message under them', async (_case, answerTab, message) => {
    getFeed.mockResolvedValueOnce(withModules)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    answerTab()
    await ui.show({ section: 'parts' })
    await waitFor(() => expect(ui.getByTestId(message)).toBeTruthy())
    expect(drawn(ui)).toEqual(['card-CAR:q1', 'card-OPERATOR:o1'])
  })

  it('come fresh with a refresh of another tab too', async () => {
    getFeed.mockImplementation(async ({ section }) => (section === 'all' ? withModules : { ...p2, section }))
    const ref = React.createRef<HomeListHandle>()
    const ui = await renderList({ section: 'cars' }, ref)
    await waitFor(() => expect(ui.getByTestId('card-CAR:q1')).toBeTruthy())
    getFeed.mockClear()
    await act(async () => ref.current?.goHome())
    await waitFor(() => expect(getFeed.mock.calls.map(([asked]) => asked.section).sort()).toEqual(['all', 'cars']))
  })
})

describe('the bars that stick to the top', () => {
  // In these tests the page's top is 700 high, and the filters are the first row under it, 200 high.
  const HEADER = 700
  const FIRST_AD = HEADER + 200 - 54 - 14

  async function readyHome(over?: Parameters<typeof renderList>[0]) {
    getFeed.mockResolvedValue(p1)
    const ui = await renderList(over)
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await fireEvent(ui.getByTestId('home-list-top'), 'layout', { nativeEvent: { layout: { height: HEADER } } })
    return ui
  }
  const footerRoom = (ui: Awaited<ReturnType<typeof renderList>>) =>
    StyleSheet.flatten(ui.getByTestId('home-list-footer').props.style).minHeight
  const shownBars = async (ui: Awaited<ReturnType<typeof renderList>>, y: number) => {
    await scrollTo(ui, y)
    // The shared values are read again when the page is drawn.
    await ui.show({})
    return ['home-sticky-categories', 'home-sticky-filters'].filter(
      (id) => StyleSheet.flatten(ui.getByTestId(id, { includeHiddenElements: true }).props.style).opacity === 1,
    )
  }

  it('shows the sections from 160 on, then the filters once their own row has passed', async () => {
    const ui = await readyHome()
    expect(await shownBars(ui, 160)).toEqual([])
    expect(await shownBars(ui, 161)).toEqual(['home-sticky-categories'])
    expect(await shownBars(ui, 829)).toEqual(['home-sticky-categories'])
    expect(await shownBars(ui, 830)).toEqual(['home-sticky-filters'])
    expect(await shownBars(ui, 0)).toEqual([])
  })

  it('a filter picked in the page leaves the page where it is', async () => {
    const ui = await readyHome()
    const inPage = within(ui.getByTestId('home-filters'))
    await fireEvent.press(inPage.getByTestId('home-filter-all'))
    expect(ui.props.onSelectSection).not.toHaveBeenCalled()
    await fireEvent.press(inPage.getByTestId('home-filter-cars'))
    expect(ui.props.onSelectSection).toHaveBeenCalledWith('cars')
    // The ads of "all" go before the cars come, and the page must not get shorter meanwhile.
    await ui.show({ onSelectSection: jest.fn() })
    expect(footerRoom(ui)).toBe(1000)
    await ui.show({ section: 'cars' })
    await act(async () => new Promise((resolve) => requestAnimationFrame(resolve)))
    expect(mockScrollToOffset).not.toHaveBeenCalled()
  })

  it('a filter picked in the bar starts from the first ad, also when it is the one already open', async () => {
    const ui = await readyHome()
    await shownBars(ui, 2000)
    const bar = within(ui.getByTestId('home-sticky-filters'))
    await fireEvent.press(bar.getByTestId('home-filter-cars'))
    expect(ui.props.onSelectSection).toHaveBeenCalledWith('cars')
    expect(mockScrollToOffset).not.toHaveBeenCalled()
    await ui.show({ section: 'cars' })
    await waitFor(() => expect(mockScrollToOffset).toHaveBeenCalledWith({ offset: FIRST_AD, animated: false }))

    mockScrollToOffset.mockClear()
    await fireEvent.press(bar.getByTestId('home-filter-cars'))
    expect(mockScrollToOffset).toHaveBeenCalledWith({ offset: FIRST_AD, animated: false })
    expect(ui.props.onSelectSection).toHaveBeenCalledTimes(1)

    // The next one is picked in the page, which stays where it is.
    mockScrollToOffset.mockClear()
    await fireEvent.press(within(ui.getByTestId('home-filters')).getByTestId('home-filter-parts'))
    await ui.show({ section: 'parts' })
    await act(async () => new Promise((resolve) => requestAnimationFrame(resolve)))
    expect(mockScrollToOffset).not.toHaveBeenCalled()
  })

  it('keeps room under a short section, so its first ad can still reach the bar', async () => {
    const ui = await readyHome()
    await ui.show({})
    const page = HEADER + mockListProps.data.length * 200 + footerRoom(ui) + mockListProps.contentContainerStyle.paddingBottom
    expect(page).toBe(FIRST_AD + 1000)
  })

  it('opens a section from the bar, which takes no touch while it is away', async () => {
    const ui = await readyHome()
    await fireEvent.press(ui.getByTestId('home-sticky-buses'))
    expect(ui.props.onOpenCategory).not.toHaveBeenCalled()
    await shownBars(ui, 400)
    await fireEvent.press(ui.getByTestId('home-sticky-buses'))
    expect(ui.props.onOpenCategory).toHaveBeenCalledWith(expect.objectContaining({ id: 'buses' }))
  })
})

describe('the bottom bar, hidden by a scroll', () => {
  async function scrolledDownHome() {
    getFeed.mockResolvedValue(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await scrollTo(ui, 700)
    expect(nav.barHidden.value).toBe(true)
    return ui
  }

  // The new content may be too short to scroll, and then no scroll would bring it back.
  it('comes back when another tab opens, before its cards arrive and after', async () => {
    const ui = await scrolledDownHome()
    let answer = () => {}
    getFeed.mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve(page([], { section: 'cars' })))))
    await ui.show({ section: 'cars' })
    expect(nav.barHidden.value).toBe(false)

    nav.barHidden.value = true
    await act(async () => answer())
    await waitFor(() => expect(ui.getByTestId('home-feed-empty-cars')).toBeTruthy())
    expect(nav.barHidden.value).toBe(false)
  })

  it('comes back when the same tab gets new content', async () => {
    await scrolledDownHome()
    getFeed.mockResolvedValue(page([card('8', 'large')], { sessionId: 's2', generatedAt: '2026-12-13T11:00:00.000Z' }))
    await act(async () => mockListProps.refreshControl.props.onRefresh())
    await waitFor(() => expect(nav.barHidden.value).toBe(false))
  })

  it('stays hidden while more of the same list loads', async () => {
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await scrollTo(ui, 3500)
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    expect(nav.barHidden.value).toBe(true)
  })
})

describe('text table', () => {
  it('has an empty text for every tab and an error text for every kind', () => {
    for (const k of ['all', 'cars', 'buses', 'equipment', 'parts', 'services', 'operators'] as const) {
      expect(HOME_FEED_TEXTS.empty[k].title.length).toBeGreaterThan(0)
    }
    for (const k of ['network', 'server', 'rate_limited'] as const) {
      expect(HOME_FEED_TEXTS.error[k].title.length).toBeGreaterThan(0)
    }
    expect(HOME_FEED_TEXTS.newAds(1, false)).toBe('إعلان جديد')
    expect(HOME_FEED_TEXTS.newAds(99, true)).toBe('+99 إعلانات جديدة')
    expect(<Text />).toBeTruthy()
  })
})
