import React, { useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState, Dimensions, StyleSheet, Text } from 'react-native'
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { Colors } from '../../../constants/colors'
import { whiteBarSpace } from '../../../constants/whiteBar'
import { BannerCarousel } from '../components/blocks/BannerCarousel'
import { CategoryRings } from '../components/blocks/CategoryRings'
import { HomeList, type HomeListHandle } from '../components/list/HomeList'
import { useHomeRemovedStore } from '../../../store/homeRemovedStore'
import { HOME_FEED_MAX_PAGES } from '../hooks/useHomeMorePages'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { useAuthStore } from '../../../store/authStore'
import { toastService } from '../../../store/toastStore'
import { openSupportMail } from '../../../utils/openSupportMail'
import { rememberOwnNewListing, useOwnNewListingStore } from '../store/ownNewListingStore'
import { NavVisibilityProvider, useNavVisibility, type NavVisibility } from '../../../context/NavVisibilityContext'
import { card, HERE, httpError, listing, modules, page, PLACE_UNKNOWN } from './fixtures'
import { listSpy, pageRows, pullToRefresh, reachEnd, scrollTo } from './homeListMocks'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() } }
})

jest.mock('../components/HomeCard', () => {
  const { Text: T } = require('react-native')
  return { HomeCard: ({ listing: { key, id } }: { listing: { key: string; id: string } }) => <T testID={`card-${key}`}>{id}</T> }
})

jest.mock('../events/feedEventsQueue', () => ({ trackFeedEvent: jest.fn() }))

jest.mock('../../../utils/openSupportMail', () => ({ openSupportMail: jest.fn() }))
jest.mock('../../../store/toastStore', () => ({ toastService: { show: jest.fn() } }))
jest.mock('../../../hooks/useCars', () => ({ useBrands: () => ({ data: undefined }) }))

jest.mock('react-native-reanimated', () => jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents())
jest.mock('@shopify/flash-list', () => jest.requireActual('./homeListMocks').flashListOfViews())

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

type HomeListProps = React.ComponentProps<typeof HomeList>

/** The list with its open section kept above it, as the home's screen keeps it. */
function HomeWithSection({ section: first, ...props }: HomeListProps) {
  const [section, setSection] = useState(first)
  return <HomeList {...props} section={section} onSelectSection={setSection} />
}

async function renderList(over: Partial<HomeListProps> = {}, ref?: React.Ref<HomeListHandle>, Home: React.ComponentType<HomeListProps> = HomeList) {
  const props = {
    section: 'all' as const,
    place: HERE,
    focused: true,
    onSelectSection: jest.fn(),
    refreshPlace: async () => HERE,
    onOpenCategory: jest.fn(),
    onAddListing: jest.fn(),
    onSignIn: jest.fn(),
    header: <Text>header</Text>,
    top: <Text>top</Text>,
    ...over,
  }
  const utils = await render(<Home ref={ref} {...props} />, { wrapper })
  /** The same list with another tab or place, as the home gives it. */
  const show = (next: Partial<typeof props>) => utils.rerender(<Home ref={ref} {...props} {...next} />)
  return { ...utils, props, show }
}

const toastTitles = () => jest.mocked(toastService.show).mock.calls.map(([toast]) => toast.title)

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

const p1 = page([card('1'), card('2'), card('3')], { hasMore: true, nextCursor: 'c1' })
const p2 = page([card('4')], { hasMore: false })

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
    expect(Number(listSpy.props.onEndReachedThreshold) * Dimensions.get('window').height).toBeCloseTo(500)
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('home-feed-end')).toBeTruthy())
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: 'c1' })
    expect(ui.getByText(HOME_FEED_TEXTS.end.title)).toBeTruthy()
    await fireEvent.press(ui.getByTestId('home-support'))
    expect(openSupportMail).toHaveBeenCalledTimes(1)
    await fireEvent.press(ui.getByTestId('home-feed-back-to-top'))
    expect(listSpy.scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
  })

  it('4: first-open error with a retry', async () => {
    getFeed.mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('home-feed-error-server')).toBeTruthy())
    await fireEvent.press(ui.getByText(HOME_FEED_TEXTS.retry))
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
  })

  it('shows the header alone while the first ads come and once they failed, and the rest of the page with them', async () => {
    let fail = () => {}
    getFeed.mockImplementationOnce(() => new Promise((_, reject) => (fail = () => reject(httpError(400, 'VALIDATION_FAILED')))))
    getFeed.mockResolvedValueOnce(p2)
    const ui = await renderList()
    const parts = () => [ui.queryByText('header'), ui.queryByText('top'), ui.queryByTestId('home-filters')].map(Boolean)
    expect(parts()).toEqual([true, false, false])
    await act(async () => fail())
    await waitFor(() => expect(ui.getByTestId('home-feed-error-server')).toBeTruthy())
    expect(parts()).toEqual([true, false, false])
    await fireEvent.press(ui.getByTestId('home-retry'))
    await waitFor(() => expect(parts()).toEqual([true, true, true]))
  })

  it.each([
    ['came', () => getFeed.mockResolvedValueOnce(p2), 'تم تحديث الإعلانات'],
    ['did not come', () => getFeed.mockRejectedValueOnce(httpError(400, 'VALIDATION_FAILED')), 'تعذّر تحديث الإعلانات'],
  ])('says so when the new ads of a refresh %s, and keeps the ads on the screen', async (_case, answer, said) => {
    getFeed.mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    answer()
    await pullToRefresh()
    expect(toastTitles()).toEqual([said])
    expect(ui.getByTestId('card-CAR:4')).toBeTruthy()
  })

  it('reads the place again before a refresh, and brings the ads of where the phone is now', async () => {
    const moved = { ready: true, params: { lat: 17.02, lng: 54.09 } }
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2)
    let found = () => {}
    const refreshPlace = () => new Promise<typeof moved>((resolve) => (found = () => resolve(moved)))
    const ui = await renderList({ refreshPlace })
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await act(async () => {
      void listSpy.props.refreshControl?.props.onRefresh?.()
    })
    expect(listSpy.props.refreshControl?.props.refreshing).toBe(true)
    // The home gives the list its new place while the refresh asks with it.
    await act(async () => found())
    await ui.show({ place: moved })
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    expect(getFeed.mock.calls.map(([asked]) => asked.location)).toEqual([undefined, moved.params])
    expect(listSpy.props.refreshControl?.props.refreshing).toBe(false)
    expect(toastTitles()).toEqual(['تم تحديث الإعلانات'])
  })

  it('asks for nothing when the page is pulled with no connection, and says why', async () => {
    getFeed.mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await act(async () => onlineManager.setOnline(false))
    await pullToRefresh()
    expect(toastTitles()).toEqual(['لا يوجد اتصال'])
    expect(getFeed).toHaveBeenCalledTimes(1)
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

  it('keeps the ads when a new place is picked with no connection, and brings its ads when there is one', async () => {
    getFeed.mockResolvedValueOnce(p1).mockRejectedValueOnce(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' })).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await act(async () => onlineManager.setOnline(false))
    await ui.show({ place: { ready: true, params: { wilayaId: 7 } } })
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
    expect(ui.getByTestId('card-CAR:1')).toBeTruthy()
    await act(async () => onlineManager.setOnline(true))
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    expect(getFeed).toHaveBeenLastCalledWith(expect.objectContaining({ location: { wilayaId: 7 } }))
  })

  it('starts again from the first page on a refresh, without the pages that came after it', async () => {
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2).mockResolvedValueOnce(page([card('7')], { sessionId: 's2' }))
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await pullToRefresh()
    await waitFor(() => expect(ui.getByTestId('card-CAR:7')).toBeTruthy())
    expect(ui.queryByTestId('card-CAR:4')).toBeNull()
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
    expect(listSpy.scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
    expect(getFeed.mock.calls[1][0]).toMatchObject({ cursor: null })
  })

  it('counts a card seen when half of it was on screen for a second, once per session', async () => {
    getFeed.mockResolvedValueOnce(p1)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    // Nothing is read while the list scrolls: no per-frame viewability on the list.
    expect(listSpy.props.viewabilityConfig).toBeUndefined()
    expect(listSpy.props.onViewableItemsChanged).toBeUndefined()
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

  it('12: a reader who has signed in is offered another try instead', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: 'me' } as ReturnType<typeof useAuthStore.getState>['user'] })
    getFeed.mockResolvedValueOnce(p1).mockRejectedValueOnce(httpError(429))
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('home-feed-more-error')).toBeTruthy())
  })

  it('brings back the pages let go at the top once the reader is near them', async () => {
    getFeed.mockImplementation(async ({ cursor }) => {
      const at = Number(cursor ?? 0)
      return page([card(`p${at}`)], { hasMore: true, nextCursor: String(at + 1) })
    })
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:p0')).toBeTruthy())
    for (let at = 1; at <= HOME_FEED_MAX_PAGES; at += 1) {
      await reachEnd()
      await waitFor(() => expect(ui.getByTestId(`card-CAR:p${at}`)).toBeTruthy())
    }
    expect(ui.queryByTestId('card-CAR:p1')).toBeNull()

    await scrollTo(ui.getByTestId('flash-list'), 5000)
    expect(ui.queryByTestId('card-CAR:p1')).toBeNull()
    await scrollTo(ui.getByTestId('flash-list'), 500)
    await waitFor(() => expect(ui.getByTestId('card-CAR:p1')).toBeTruthy())
  })

  it('14: the home tab goes up to the top, or brings a fresh page when already there', async () => {
    getFeed.mockResolvedValue(p2)
    const ref = React.createRef<HomeListHandle>()
    const ui = await renderList({}, ref)
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())

    await scrollTo(ui.getByTestId('flash-list'), 300)
    await act(async () => ref.current?.goHome())
    expect(listSpy.scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: true })
    expect(getFeed).toHaveBeenCalledTimes(1)

    await scrollTo(ui.getByTestId('flash-list'), 0)
    await act(async () => ref.current?.goHome())
    await waitFor(() => expect(getFeed).toHaveBeenCalledTimes(2))
  })
})

describe('the modules above the feed', () => {
  const withModules = page([card('1')], {
    modules: modules({ quickPicks: [listing('q1')], operators: [listing('o1', 'OPERATOR')], operatorsOnline: 1 }),
  })
  const drawn = (ui: Awaited<ReturnType<typeof renderList>>) => ui.getAllByTestId(/^card-/).map((el) => el.props.testID)

  it('are drawn over the cards of the feed', async () => {
    getFeed.mockResolvedValue(withModules)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    expect(drawn(ui)).toEqual(['card-CAR:q1', 'card-OPERATOR:o1', 'card-CAR:1'])
  })

  it('stand under the line about the listing the user just published', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: 'me' } as ReturnType<typeof useAuthStore.getState>['user'] })
    rememberOwnNewListing('CAR', { data: { id: '1', title: 'mine' } }, 'me')
    getFeed.mockResolvedValue(withModules)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('home-row-own')).toBeTruthy())
    expect(pageRows()[0].type).toBe('own')
    expect(drawn(ui)).toEqual(['card-CAR:q1', 'card-OPERATOR:o1', 'card-CAR:1'])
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

it('shows no scroll bar, down the page or along any of its rows', async () => {
  const quickPicks = [listing('q1')]
  getFeed.mockResolvedValue(page([card('1')], { modules: modules({ quickPicks, nearbyServices: quickPicks, operators: quickPicks }) }))
  const top = (
    <>
      <CategoryRings onOpen={jest.fn()} />
      <BannerCarousel onOpen={jest.fn()} />
    </>
  )
  const ui = await renderList({ top })
  await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())

  const scrolls = ui.container.queryAll((view) => view.type === 'RCTScrollView')
  const [down, along] = [scrolls.filter((view) => !view.props.horizontal), scrolls.filter((view) => view.props.horizontal)]
  expect(down.map((view) => view.props.showsVerticalScrollIndicator)).toEqual([false])
  // The rings, the banners and the three rows of cards.
  expect(along.map((view) => view.props.showsHorizontalScrollIndicator)).toEqual(Array(5).fill(false))
})

it('a first open that fails puts its message in the middle of what the header and the bottom bar leave', async () => {
  getFeed.mockRejectedValue(httpError(400, 'VALIDATION_FAILED'))
  const ui = await renderList()
  await waitFor(() => expect(ui.getByTestId('home-feed-error-server')).toBeTruthy())
  const room = StyleSheet.flatten(ui.getByTestId('home-feed-error-server').parent?.props.style)
  // The header is as tall as its round buttons, 48, with 6 over them and 7 under.
  expect(room.minHeight).toBe(Dimensions.get('window').height - 61 - whiteBarSpace(0))
  expect(room.justifyContent).toBe('center')
})

describe('the bar that sticks to the top', () => {
  // In these tests the page's top is 700 high, and the filters are the first row under it, 200 high.
  const HEADER = 700
  const FIRST_AD = HEADER + 200 - 54 - 14

  async function readyHome(Home?: typeof HomeWithSection) {
    getFeed.mockResolvedValue(p1)
    const ui = await renderList({}, undefined, Home)
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await fireEvent(ui.getByTestId('home-list-top'), 'layout', { nativeEvent: { layout: { height: HEADER } } })
    return ui
  }
  const barAt = async (ui: Awaited<ReturnType<typeof renderList>>, y: number) => {
    await scrollTo(ui.getByTestId('flash-list'), y)
    // The shared values are read again when the page is drawn.
    await ui.show({})
    return StyleSheet.flatten(ui.getByTestId('home-sticky-categories', { includeHiddenElements: true }).props.style)
  }

  it('is the sections, from 160 on and all the way down the ads', async () => {
    const ui = await readyHome()
    expect((await barAt(ui, 160)).opacity).toBe(0)
    for (const y of [161, 829, 830, 5000]) expect((await barAt(ui, y)).opacity).toBe(1)
    expect((await barAt(ui, 0)).opacity).toBe(0)
  })

  // From his phone (Dec 23): the page showed through the bar.
  it('lets nothing of the page show through', async () => {
    const ui = await readyHome()
    expect((await barAt(ui, 400)).backgroundColor).toBe(Colors.page)
  })

  // He wants them in the page alone (Dec 23).
  it('never holds the filters: they pass under it with their own row', async () => {
    const ui = await readyHome()
    await barAt(ui, 5000)
    expect(ui.getAllByTestId('home-filters-row', { includeHiddenElements: true })).toHaveLength(1)
    expect(within(ui.getByTestId('home-sticky-categories')).queryByTestId(/^home-filter/)).toBeNull()
  })

  it('asks for a section when its filter is picked, and not for the one already open', async () => {
    const ui = await readyHome()
    await fireEvent.press(ui.getByTestId('home-filter-all'))
    expect(ui.props.onSelectSection).not.toHaveBeenCalled()
    await fireEvent.press(ui.getByTestId('home-filter-cars'))
    expect(ui.props.onSelectSection).toHaveBeenCalledWith('cars')
  })

  // The ads of "all" go before the cars come, and the reader's place must not go with them.
  it('a filter picked in the page leaves the page where it is, in every draw until the cars come', async () => {
    const ui = await readyHome(HomeWithSection)
    getFeed.mockReturnValue(new Promise(() => {}))
    listSpy.drawnLengths = []
    await fireEvent.press(ui.getByTestId('home-filter-cars'))
    await act(async () => new Promise((resolve) => requestAnimationFrame(resolve)))
    expect(ui.queryByTestId('card-CAR:1')).toBeNull()
    expect(HEADER + Math.min(...listSpy.drawnLengths)).toBeGreaterThanOrEqual(FIRST_AD + 1000)
    expect(listSpy.scrollToOffset).not.toHaveBeenCalled()
  })

  it('keeps room under a short section, so its first ad can still reach the bar', async () => {
    const ui = await readyHome()
    await ui.show({})
    expect(HEADER + (listSpy.drawnLengths.at(-1) ?? 0)).toBe(FIRST_AD + 1000)
  })

  it('opens a section from the bar, which takes no touch while it is away', async () => {
    const ui = await readyHome()
    await fireEvent.press(ui.getByTestId('home-sticky-buses'))
    expect(ui.props.onOpenCategory).not.toHaveBeenCalled()
    await barAt(ui, 400)
    await fireEvent.press(ui.getByTestId('home-sticky-buses'))
    expect(ui.props.onOpenCategory).toHaveBeenCalledWith(expect.objectContaining({ id: 'buses' }))
  })
})

describe('the bottom bar, hidden by a scroll', () => {
  async function scrolledDownHome() {
    getFeed.mockResolvedValue(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    await scrollTo(ui.getByTestId('flash-list'), 700)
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
    getFeed.mockResolvedValue(page([card('8')], { sessionId: 's2', generatedAt: '2026-12-13T11:00:00.000Z' }))
    await pullToRefresh()
    await waitFor(() => expect(nav.barHidden.value).toBe(false))
  })

  it('stays hidden while more of the same list loads', async () => {
    getFeed.mockResolvedValueOnce(p1).mockResolvedValueOnce(p2)
    const ui = await renderList()
    await waitFor(() => expect(ui.getByTestId('card-CAR:1')).toBeTruthy())
    await scrollTo(ui.getByTestId('flash-list'), 3500)
    await reachEnd()
    await waitFor(() => expect(ui.getByTestId('card-CAR:4')).toBeTruthy())
    expect(nav.barHidden.value).toBe(true)
  })
})

it('says how many new ads there are, in words that fit the number', () => {
  expect([1, 4].map((count) => HOME_FEED_TEXTS.newAds(count, false))).toEqual(['إعلان جديد', '4 إعلانات جديدة'])
  expect(HOME_FEED_TEXTS.newAds(99, true)).toBe('+99 إعلانات جديدة')
})
