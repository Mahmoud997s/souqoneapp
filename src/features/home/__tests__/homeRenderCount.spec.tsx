import React, { Profiler } from 'react'
import { AppState, Text } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { favoritesApi } from '../../../api/favorites'
import { getCardModel } from '../../../components/cards/model/cardModel'
import { useAuthStore } from '../../../store/authStore'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { homeFeedApi } from '../api/homeFeed'
import { BannerCarousel } from '../components/blocks/BannerCarousel'
import { HomeList } from '../components/list/HomeList'
import { homeFeedKeys, homeViewerKey } from '../hooks/homeFeedKeys'
import { useCardGlow, useEdgeTurn, useMayTurn, useTilesGlow } from '../hooks/useHomeMotion'
import { card, HERE, listing, modules, page } from './fixtures'
import { reachEnd, scrollTo } from './homeListMocks'

/** How much of the page is drawn again when one thing in it changes. */
jest.mock('react-native-reanimated', () => jest.requireActual('../../../__tests__/helpers/reanimatedOnTestEvents').reanimatedOnTestEvents())
jest.mock('@shopify/flash-list', () => jest.requireActual('./homeListMocks').flashListOfViews())
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }), router: { push: jest.fn() } }))
jest.mock('../api/homeFeed', () => ({
  ...jest.requireActual('../api/homeFeed'),
  homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() },
}))
jest.mock('../../../api/favorites', () => ({ favoritesApi: { ids: jest.fn(), add: jest.fn() } }))
jest.mock('../events/feedEventsQueue', () => ({ trackFeedEvent: jest.fn() }))
jest.mock('../../../hooks/useCars', () => ({ useBrands: () => ({ data: undefined }) }))
// The real rules, counted: a card asks for its model once each time it is drawn.
jest.mock('../../../components/cards/model/cardModel', () => {
  const actual = jest.requireActual('../../../components/cards/model/cardModel')
  return { ...actual, getCardModel: jest.fn(actual.getCardModel) }
})
// The real movement, watched: the page says when its moving parts are on the screen.
jest.mock('../hooks/useHomeMotion', () => {
  const actual = jest.requireActual('../hooks/useHomeMotion')
  return {
    ...actual,
    useEdgeTurn: jest.fn(actual.useEdgeTurn),
    useMayTurn: jest.fn(actual.useMayTurn),
    useCardGlow: jest.fn(actual.useCardGlow),
    useTilesGlow: jest.fn(actual.useTilesGlow),
  }
})

Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true })

const drawnCards = () => jest.mocked(getCardModel).mock.calls.map(([item]) => item.id)
const forgetDraws = () => jest.mocked(getCardModel).mockClear()

const FIRST = page([card('1'), card('2'), card('3')], {
  hasMore: true,
  nextCursor: 'c1',
  modules: modules({ quickPicks: [listing('q1')], nearbyServices: [listing('n1', 'SERVICE')] }),
})
const SECOND = page([card('4')])

let client: QueryClient
// The home gives the list the same functions each time it draws.
const PROPS = {
  place: HERE,
  focused: true,
  onSelectSection: jest.fn(),
  refreshPlace: async () => HERE,
  onOpenCategory: jest.fn(),
  onAddListing: jest.fn(),
  onSignIn: jest.fn(),
  header: <Text>header</Text>,
  top: <BannerCarousel onOpen={jest.fn()} />,
}
const onDraw = jest.fn()
const home = (section: HomeFeedSection) => (
  <QueryClientProvider client={client}>
    <Profiler id="home" onRender={onDraw}>
      <HomeList section={section} {...PROPS} />
    </Profiler>
  </QueryClientProvider>
)

async function openHome() {
  const view = await render(home('all'))
  await waitFor(() => expect(drawnCards()).toHaveLength(5))
  // The favourites and the count of new ads arrive after the cards and draw the page too, however late they are.
  await waitFor(() => {
    expect(favoritesApi.ids).toHaveBeenCalled()
    expect(homeFeedApi.getNewCount).toHaveBeenCalled()
    expect(client.isFetching()).toBe(0)
  })
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  forgetDraws()
  return view
}

beforeEach(async () => {
  await AsyncStorage.clear()
  jest.clearAllMocks()
  useAuthStore.setState({ user: { id: 'me' } as ReturnType<typeof useAuthStore.getState>['user'], isLoggedIn: true })
  jest.mocked(favoritesApi.ids).mockResolvedValue({ data: [] } as never)
  jest.mocked(homeFeedApi.getNewCount).mockResolvedValue({ count: 0, capped: false })
  jest.mocked(homeFeedApi.getFeed).mockImplementation(async ({ section, cursor }) => {
    if (section === 'cars') return { ...SECOND, section }
    return cursor ? SECOND : FIRST
  })
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})
afterEach(() => client.clear())

it('draws no card on a scroll, with the bars that stick coming and going', async () => {
  await openHome()
  for (const y of [100, 400, 3000, 0]) await scrollTo(screen.getAllByTestId('flash-list')[0], y)
  expect(drawnCards()).toEqual([])
})

it('draws nothing at all while the banners go from one to the next', async () => {
  await openHome()
  onDraw.mockClear()
  for (const x of [120, 700, 0]) {
    await fireEvent.scroll(screen.getByTestId('home-banners-row'), {
      nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: 1500 }, layoutMeasurement: { width: 400 } },
    })
  }
  expect(onDraw).not.toHaveBeenCalled()
})

it('moves the quick picks only until they are scrolled away, and draws no card for it', async () => {
  await openHome()
  const areShown = () => jest.mocked(useEdgeTurn).mock.lastCall?.[0].areShown.value
  const seen = []
  // The row of quick picks is the first one, 200 high, and the bar over it is 54.
  for (const y of [0, 145, 146, 3000, 0]) {
    await scrollTo(screen.getAllByTestId('flash-list')[0], y)
    seen.push(areShown())
  }
  expect(seen).toEqual([true, true, false, false, true])
  expect(drawnCards()).toEqual([])
})

it("moves the light over the banners and the sections' pictures only until the last of them is scrolled away, and not before the page is laid out", async () => {
  await openHome()
  const areShown = () => jest.mocked(useTilesGlow).mock.lastCall?.[0].areShown.value
  expect(areShown()).toBe(false)
  await fireEvent(screen.getByTestId('home-list-top'), 'layout', { nativeEvent: { layout: { height: 700 } } })
  const seen = []
  // The pictures end 22 over the end of the page's top, and the bar over them is 54.
  for (const y of [0, 623, 624, 3000, 0]) {
    await scrollTo(screen.getAllByTestId('flash-list')[0], y)
    seen.push(areShown())
  }
  expect(seen).toEqual([true, true, false, false, true])
  expect(drawnCards()).toEqual([])
})

it.each([
  // The first row, 200 high under a top of 700, and the bar over it is 54.
  ["the light over the quick picks' photos", useCardGlow, 845],
  // The banners end 289 over the end of the page's top.
  ['the turn of the banners', useMayTurn, 356],
] as const)('keeps %s going only until they are scrolled away', async (_part, movement, last) => {
  await openHome()
  await fireEvent(screen.getByTestId('home-list-top'), 'layout', { nativeEvent: { layout: { height: 700 } } })
  const seen = []
  for (const y of [0, last, last + 1, 0]) {
    await scrollTo(screen.getAllByTestId('flash-list')[0], y)
    seen.push(jest.mocked(movement).mock.lastCall?.[0].areShown.value)
  }
  expect(seen).toEqual([true, true, false, true])
})

it('draws no card when its heart is pressed: the heart draws itself', async () => {
  jest.mocked(favoritesApi.add).mockResolvedValue({ data: { favorited: true } } as never)
  await openHome()
  jest.mocked(favoritesApi.ids).mockResolvedValue({ data: ['LISTING:1'] } as never)
  const hearts = () => screen.getAllByTestId('card-favorite')
  await fireEvent.press(hearts()[2])
  await waitFor(() => expect(screen.getAllByRole('button', { name: 'إزالة من المفضلة' })).toHaveLength(1))
  expect(drawnCards()).toEqual([])
})

it('draws only the new cards when the next page comes', async () => {
  await openHome()
  await reachEnd()
  await waitFor(() => expect(drawnCards()).toContain('4'))
  expect(drawnCards()).toEqual(['4'])
})

it('draws only the ads of the feed when a filter is picked, and leaves the parts above them', async () => {
  const view = await openHome()
  await view.rerender(home('cars'))
  await waitFor(() => expect(drawnCards()).toContain('4'))
  expect(drawnCards()).toEqual(['4'])
})

it('draws no card when new ads are counted', async () => {
  await openHome()
  jest.mocked(homeFeedApi.getNewCount).mockResolvedValue({ count: 3, capped: false })
  await act(async () => client.refetchQueries({ queryKey: homeFeedKeys.newCount(homeViewerKey('me'), 'all', FIRST.generatedAt) }))
  await waitFor(() => expect(screen.getByTestId('home-new-ads-pill')).toBeTruthy())
  expect(drawnCards()).toEqual([])
})
