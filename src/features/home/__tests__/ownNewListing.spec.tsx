import React from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import { useHomeFeed } from '../hooks/useHomeFeed'
import { buildHomeRows, reuseHomeRows } from '../utils/buildHomeRows'
import { feedPositions } from '../events/homeImpressions'
import {
  OWN_NEW_LISTING_TTL_MS,
  createdListingFrom,
  forgetOwnNewListing,
  ownNewListingItem,
  rememberOwnNewListing,
  useOwnNewListingStore,
} from '../store/ownNewListingStore'
import { useAuthStore } from '../../../store/authStore'
import { card, page, strip } from './fixtures'

jest.mock('../api/homeFeed', () => {
  const actual = jest.requireActual('../api/homeFeed')
  return { ...actual, homeFeedApi: { getFeed: jest.fn(), getConfig: jest.fn(), getNewCount: jest.fn() } }
})

const getFeed = homeFeedApi.getFeed as jest.Mock
const OWNER = 'user-owner'

const shape = (rows: ReturnType<typeof buildHomeRows>) =>
  rows.map((r) =>
    r.type === 'own'
      ? `own(${r.item.id})`
      : r.type === 'pair'
      ? `pair(${r.items.map((i) => i.id).join(',')})`
      : r.type === 'large'
      ? `large(${r.item.id})`
      : r.type === 'strip'
      ? `strip(${r.strip.items.map((e) => e.id).join(',')})`
      : r.type,
  )

let client: QueryClient
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
)

beforeEach(async () => {
  await AsyncStorage.clear()
  jest.clearAllMocks()
  useOwnNewListingStore.getState().forget()
  useAuthStore.setState({ isLoggedIn: false, user: null } as any)
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(() => {
  client.clear()
  cleanup()
  jest.useRealTimers()
})

describe('the create answer (G3)', () => {
  it('reads the listing from the axios body, a wrapped body, or the object itself', () => {
    expect(createdListingFrom({ data: { id: 'a1', title: 'x' } })).toEqual({ id: 'a1', title: 'x' })
    expect(createdListingFrom({ data: { data: { id: 'a2' } } })).toEqual({ id: 'a2' })
    expect(createdListingFrom({ id: 'a3' })).toEqual({ id: 'a3' })
    expect(createdListingFrom({ data: {} })).toBeNull()
    expect(createdListingFrom(null)).toBeNull()
  })

  it('keeps the listing for its owner only, with its photos in the seller order', () => {
    rememberOwnNewListing(
      'CAR',
      { data: { id: 'c9', images: [{ url: 'b', order: 1 }, { url: 'a', order: 0 }] } },
      OWNER,
    )
    const { listing } = useOwnNewListingStore.getState()
    expect(listing).toMatchObject({ entityType: 'CAR', id: 'c9', ownerId: OWNER })
    expect((listing!.card.images as { url: string }[]).map((i) => i.url)).toEqual(['a', 'b'])
  })

  it('uses the photos that were saved after the create call when the screen gives them', () => {
    rememberOwnNewListing('BUS', { data: { id: 'b1' } }, OWNER, { images: ['u1', 'u2'] })
    expect(useOwnNewListingStore.getState().listing!.card).toMatchObject({ images: ['u1', 'u2'], _count: { images: 2 } })
  })

  it('does nothing with no signed-in owner or no id', () => {
    rememberOwnNewListing('CAR', { data: { id: 'c1' } }, null)
    rememberOwnNewListing('CAR', { data: {} }, OWNER)
    expect(useOwnNewListingStore.getState().listing).toBeNull()
  })

  it('an edit of that listing takes it off the top; an edit of another does not', () => {
    rememberOwnNewListing('CAR', { data: { id: 'c1' } }, OWNER)
    forgetOwnNewListing('other')
    expect(useOwnNewListingStore.getState().listing).not.toBeNull()
    forgetOwnNewListing('c1')
    expect(useOwnNewListingStore.getState().listing).toBeNull()
  })

  it('shows only to its owner, in "الكل" and in its own section', () => {
    rememberOwnNewListing('PART', { data: { id: 'p1' } }, OWNER)
    const { listing } = useOwnNewListingStore.getState()
    expect(ownNewListingItem(listing, OWNER, 'all')).toMatchObject({ key: 'PART:p1', layout: 'large' })
    expect(ownNewListingItem(listing, OWNER, 'parts')).not.toBeNull()
    expect(ownNewListingItem(listing, OWNER, 'cars')).toBeNull()
    expect(ownNewListingItem(listing, 'someone-else', 'all')).toBeNull()
    expect(ownNewListingItem(listing, null, 'all')).toBeNull()
  })
})

describe('the own row in the feed (G3)', () => {
  const own = card('9', 'large')

  it('goes first, and the feed copy of the same listing is left out (cards and strips)', () => {
    const items = [card('1', 'large'), card('9', 'small'), strip('st', ['9', '5'])]
    const serviceOwn = { ...own, key: 'SERVICE:9', entityType: 'SERVICE' as const }
    expect(shape(buildHomeRows(items, { hasMore: false, own }))).toEqual(['own(9)', 'large(1)', 'strip(9,5)', 'end'])
    expect(shape(buildHomeRows(items, { hasMore: false, own: serviceOwn }))).toEqual([
      'own(9)',
      'large(1)',
      'pair(9)',
      'strip(5)',
      'end',
    ])
  })

  it('is not shown once the listing was removed from the home', () => {
    const rows = buildHomeRows([card('1', 'large')], { hasMore: false, own, removedKeys: new Set(['CAR:9']) })
    expect(shape(rows)).toEqual(['large(1)', 'end'])
  })

  it('is kept as the same row object while the listing does not change, and counts no feed place', () => {
    const first = buildHomeRows([card('1', 'large')], { hasMore: true, own })
    const again = reuseHomeRows(first, buildHomeRows([card('1', 'large')], { hasMore: true, own: { ...own } }))
    expect(again[0]).toBe(first[0])
    // Not served by the feed: no impression place for it.
    expect(feedPositions(first).has('CAR:9')).toBe(false)
    expect(feedPositions(first).get('CAR:1')).toBe(0)
  })

  it('useHomeFeed puts it on top for its owner, and not for another account on the same phone', async () => {
    useAuthStore.setState({ isLoggedIn: true, user: { id: OWNER } } as any)
    rememberOwnNewListing('CAR', { data: { id: '9', title: 'mine' } }, OWNER)
    const feedPage = page([card('1', 'large'), card('9', 'large')])
    let resolveFirstPage!: (value: ReturnType<typeof page>) => void
    getFeed.mockResolvedValue(feedPage)
    getFeed.mockImplementationOnce(
      () => new Promise<ReturnType<typeof page>>((resolve) => { resolveFirstPage = resolve })
    )
    const { result } = await renderHook(() => useHomeFeed({ section: 'all', enabled: true }), { wrapper })
    // Nothing on top of the skeleton: the row waits for the feed.
    expect(result.current.isInitialLoading).toBe(true)
    expect(result.current.rows).toEqual([])
    await act(async () => {
      resolveFirstPage(feedPage)
    })
    await waitFor(() => expect(result.current.isInitialLoading).toBe(false))
    expect(shape(result.current.rows)).toEqual(['own(9)', 'large(1)', 'end'])

    await act(async () => {
      useAuthStore.setState({ isLoggedIn: true, user: { id: 'another' } } as any)
    })
    await waitFor(() => expect(shape(result.current.rows)[0]).toBe('large(1)'))
    expect(shape(result.current.rows)).toEqual(['large(1)', 'large(9)', 'end'])
  })
})

// Last in the file: fake timers here must not run under the hook tests above.
describe('the 30-minute life (G3)', () => {
  it('lets go after the feed session life (30 minutes)', () => {
    jest.useFakeTimers()
    rememberOwnNewListing('CAR', { data: { id: 'c1' } }, OWNER)
    act(() => jest.advanceTimersByTime(OWN_NEW_LISTING_TTL_MS - 1))
    expect(useOwnNewListingStore.getState().listing).not.toBeNull()
    act(() => jest.advanceTimersByTime(1))
    expect(useOwnNewListingStore.getState().listing).toBeNull()
  })
})
