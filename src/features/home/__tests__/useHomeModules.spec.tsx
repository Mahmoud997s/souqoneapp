import React from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import type { HomePlace } from '../hooks/homeFirstPage'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { useHomeModules } from '../hooks/useHomeModules'
import { saveHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { useAuthStore } from '../../../store/authStore'
import { card, HERE, listing, modules, page } from './fixtures'

jest.mock('../api/homeFeed', () => ({
  ...jest.requireActual('../api/homeFeed'),
  homeFeedApi: { getFeed: jest.fn(), getNewCount: jest.fn() },
}))

const getFeed = jest.mocked(homeFeedApi.getFeed)
const asked = () => getFeed.mock.calls.map(([{ section }]) => section)

const picks = (...ids: string[]) => modules({ quickPicks: ids.map((id) => listing(id)) })
const allPage = page([card('1', 'large')], { modules: picks('p1', 'p2') })
const carsPage = page([card('7', 'large')], { section: 'cars', sessionId: 's-cars' })

let client: QueryClient
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

/** The two hooks side by side, as the home's list calls them. */
async function openHome() {
  return renderHook(
    ({ section, place }: { section: HomeFeedSection; place: HomePlace }) => ({
      feed: useHomeFeed({ section, place }),
      modules: useHomeModules({ place }),
    }),
    { wrapper, initialProps: { section: 'all', place: HERE } },
  )
}

beforeEach(async () => {
  await AsyncStorage.clear()
  getFeed.mockReset()
  getFeed.mockImplementation(async ({ section }) => (section === 'all' ? allPage : carsPage))
  useAuthStore.setState({ isLoggedIn: false, user: null })
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
})

afterEach(() => client.clear())

describe('the modules above the list', () => {
  it('come with the list in one request when the home opens', async () => {
    const { result } = await openHome()
    await waitFor(() => expect(result.current.modules.rows).toHaveLength(1))
    expect(result.current.feed.rows.map((row) => row.key)).toEqual(['CAR:1', 'end'])
    expect(asked()).toEqual(['all'])
  })

  it('stay as they are when a tab is picked: only its own list is asked for', async () => {
    const { result, rerender } = await openHome()
    await waitFor(() => expect(result.current.modules.rows).toHaveLength(1))
    const { rows } = result.current.modules

    await rerender({ section: 'cars', place: HERE })
    await waitFor(() => expect(result.current.feed.rows.map((row) => row.key)).toEqual(['CAR:7', 'end']))
    expect(asked()).toEqual(['all', 'cars'])
    expect(result.current.modules.rows).toBe(rows)
  })

  it('refresh from page one of "all"', async () => {
    const { result } = await openHome()
    await waitFor(() => expect(result.current.modules.rows).toHaveLength(1))
    getFeed.mockResolvedValue({ ...allPage, modules: picks('p3') })
    await act(async () => result.current.modules.refresh())
    expect(asked()).toEqual(['all', 'all'])
    await waitFor(() =>
      expect(result.current.modules.rows).toMatchObject([{ key: 'strip:quickPicks', items: [{ id: 'p3' }] }]),
    )
  })

  it("show from the last open's copy while page one loads, and go when the server could not read them, although the copy stays", async () => {
    saveHomeFeedSnapshot('guest', 'all', allPage)
    let answer = () => {}
    getFeed.mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve(page([])))))
    const { result } = await openHome()
    await waitFor(() => expect(result.current.modules.rows).toHaveLength(1))
    await act(async () => answer())
    await waitFor(() => expect(result.current.modules.rows).toEqual([]))
    expect(result.current.feed.isEmpty).toBe(true)
  })

  it('are asked for again with the new place', async () => {
    const { result, rerender } = await openHome()
    await waitFor(() => expect(result.current.modules.rows).toHaveLength(1))
    getFeed.mockResolvedValue({ ...allPage, modules: picks('near') })
    await rerender({ section: 'all', place: { ready: true, params: { wilayaId: 7 } } })
    // The old place's modules stay until the new ones come.
    expect(result.current.modules.rows).toHaveLength(1)
    await waitFor(() => expect(result.current.modules.rows).toMatchObject([{ items: [{ id: 'near' }] }]))
    expect(getFeed).toHaveBeenCalledTimes(2)
  })
})
