import React from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react-native'
import { busesApi } from '../../api/buses'
import { equipmentApi } from '../../api/equipment'
import { listingsApi } from '../../api/listings'
import { moderationApi } from '../../api/moderation'
import { partsApi } from '../../api/parts'
import { servicesApi } from '../../api/services'
import { homeFeedKeys } from '../../features/home/hooks/homeFeedKeys'
import { homeFeedSnapshotKey } from '../../features/home/utils/homeFeedSnapshot'
import { useVerticalSimilarListings, type SimilarVertical } from '../../hooks/listing-detail/useSimilarListings'
import { useBlockUserMutation, useUnblockUserMutation } from '../../hooks/useModeration'
import { searchQueryKeys } from '../../hooks/searchQueryKeys'
import { useAuthStore } from '../../store/authStore'

jest.mock('../../api/moderation', () => ({
  moderationApi: { blockUser: jest.fn(), unblockUser: jest.fn(), getBlockedUsers: jest.fn() },
}))

const VIEWER = 'u:viewer-1'
const HOME_FEED_KEY = homeFeedKeys.feed(VIEWER, 'all', 'auto')
const HOME_SNAPSHOT_KEY = homeFeedSnapshotKey(VIEWER, 'all')

const LISTS_WITHOUT_BLOCKED_ACCOUNTS = [
  ['blocked-users'],
  ['chat-rooms'],
  ['chat-messages', 'room-1'],
  ['public-profile', 'seller-1'],
  ['public-profile-listings', 'seller-1'],
  ['listings', { limit: 30 }],
  ['car-listings', { limit: 8 }],
  ['car-listings-infinite', { limit: 30 }],
  ['buses', { limit: 8 }],
  ['buses_infinite', { limit: 30 }],
  ['equipment', { limit: 8 }],
  ['equipment-infinite', { limit: 30 }],
  ['operators', { limit: 8 }],
  ['operators-infinite', { limit: 30 }],
  ['parts', { limit: 8 }],
  ['parts-infinite', { limit: 30 }],
  ['services', { limit: 8 }],
  ['services-infinite', { limit: 30 }],
  searchQueryKeys.resultsCount({ q: 'تويوتا' }),
  searchQueryKeys.autocomplete(),
]

const SIMILAR_ADS: [SimilarVertical, { getSimilar: (id: string, limit?: number) => Promise<unknown> }][] = [
  ['car', listingsApi],
  ['bus', busesApi],
  ['equipment', equipmentApi],
  ['part', partsApi],
  ['service', servicesApi],
]

describe('blocking and unblocking an account refreshes what the app already holds', () => {
  let queryClient: QueryClient

  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: 0 } } })
    useAuthStore.setState({
      user: { id: 'viewer-1', email: 'viewer@example.com', username: 'viewer1', role: 'user', isVerified: true, createdAt: '2026-01-01T00:00:00.000Z' },
    })
    jest.mocked(moderationApi.blockUser).mockResolvedValue({ data: { blocked: true } } as never)
    jest.mocked(moderationApi.unblockUser).mockResolvedValue({ data: { unblocked: true } } as never)
  })

  afterEach(() => queryClient.clear())

  const isStale = (queryKey: readonly unknown[]) => queryClient.getQueryState(queryKey)?.isInvalidated

  describe.each([
    ['blocking', useBlockUserMutation],
    ['unblocking', useUnblockUserMutation],
  ])('%s', (_name, useChange) => {
    async function changeSeller() {
      const { result } = await renderHook(() => useChange(), { wrapper: Wrapper })
      await act(async () => result.current.mutate('seller-1'))
      await waitFor(() => expect(result.current.isSuccess).toBe(true))
    }

    it('asks again for every list that leaves out a blocked account', async () => {
      LISTS_WITHOUT_BLOCKED_ACCOUNTS.forEach((key) => queryClient.setQueryData(key, []))

      await changeSeller()

      expect(LISTS_WITHOUT_BLOCKED_ACCOUNTS.filter((key) => !isStale(key))).toEqual([])
    })

    it.each(SIMILAR_ADS)('shows the new row of similar ads under an open %s', async (vertical, api) => {
      jest
        .spyOn(api, 'getSimilar')
        .mockResolvedValueOnce({ data: [{ id: 'before' }] })
        .mockResolvedValueOnce({ data: [{ id: 'after' }] })
      const { result } = await renderHook(() => useVerticalSimilarListings(vertical, 'ad-1'), { wrapper: Wrapper })
      await waitFor(() => expect(result.current.items).toEqual([{ id: 'before' }]))

      await changeSeller()

      await waitFor(() => expect(result.current.items).toEqual([{ id: 'after' }]))
    })

    it('asks again for that account only, and for nothing that blocking does not change', async () => {
      const untouched = [['user', 'seller-2'], ['brands'], ['favorites'], ['my-listings', 'cars']]
      ;[['user', 'seller-1'], ...untouched].forEach((key) => queryClient.setQueryData(key, {}))

      await changeSeller()

      expect(isStale(['user', 'seller-1'])).toBe(true)
      expect(untouched.filter(isStale)).toEqual([])
    })

    it("drops the viewer's home, in memory and on the phone, and keeps another viewer's copy", async () => {
      const otherViewerCopy = homeFeedSnapshotKey('u:viewer-2', 'all')
      await AsyncStorage.multiSet([[HOME_SNAPSHOT_KEY, '{}'], [otherViewerCopy, '{}']])
      queryClient.setQueryData(HOME_FEED_KEY, { items: [{ id: 'blocked-ad' }] })

      await changeSeller()

      await waitFor(() => expect(queryClient.getQueryData(HOME_FEED_KEY)).toBeUndefined())
      expect(await AsyncStorage.getAllKeys()).toEqual([otherViewerCopy])
    })
  })

  it("drops the home even when the phone's storage fails", async () => {
    jest.mocked(AsyncStorage.getAllKeys).mockRejectedValueOnce(new Error('storage is broken'))
    queryClient.setQueryData(HOME_FEED_KEY, { items: [{ id: 'blocked-ad' }] })
    const { result } = await renderHook(() => useBlockUserMutation(), { wrapper: Wrapper })

    await act(async () => result.current.mutate('seller-1'))

    await waitFor(() => expect(queryClient.getQueryData(HOME_FEED_KEY)).toBeUndefined())
    expect(AsyncStorage.getAllKeys).toHaveBeenCalled()
  })

  it('changes nothing when the server refuses the block', async () => {
    jest.mocked(moderationApi.blockUser).mockRejectedValue(new Error('refused'))
    queryClient.setQueryData(['parts', {}], [])
    queryClient.setQueryData(HOME_FEED_KEY, { items: [] })
    const { result } = await renderHook(() => useBlockUserMutation(), { wrapper: Wrapper })

    await act(async () => result.current.mutate('seller-1'))
    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(isStale(['parts', {}])).toBe(false)
    expect(queryClient.getQueryData(HOME_FEED_KEY)).toEqual({ items: [] })
  })
})
