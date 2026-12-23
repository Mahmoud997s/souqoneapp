import { act, renderHook } from '@testing-library/react-native'
import { useAuthStore } from '../../../store/authStore'
import { feedPositions } from '../events/homeImpressions'
import { useOwnListingRow } from '../hooks/useOwnListingRow'
import {
  OWN_NEW_LISTING_TTL_MS,
  createdListingFrom,
  forgetOwnNewListing,
  rememberOwnNewListing,
  useOwnNewListingStore,
} from '../store/ownNewListingStore'
import { buildHomeRows } from '../utils/buildHomeRows'
import { card, listing } from './fixtures'

const OWNER = 'user-owner'

beforeEach(() => useOwnNewListingStore.getState().forget())
afterEach(() => jest.useRealTimers())

describe('the create answer (G3)', () => {
  it('reads the listing from the axios body, a wrapped body, or the object itself', () => {
    expect(createdListingFrom({ data: { id: 'a1', title: 'x' } })).toEqual({ id: 'a1', title: 'x' })
    expect(createdListingFrom({ data: { data: { id: 'a2' } } })).toEqual({ id: 'a2' })
    expect(createdListingFrom({ id: 'a3' })).toEqual({ id: 'a3' })
    expect(createdListingFrom({ data: {} })).toBeNull()
    expect(createdListingFrom(null)).toBeNull()
  })

  it('keeps the listing with its owner', () => {
    rememberOwnNewListing('CAR', { data: { id: 'c9', title: 'x' } }, OWNER)
    expect(useOwnNewListingStore.getState().listing).toMatchObject({ key: 'CAR:c9', entityType: 'CAR', id: 'c9', ownerId: OWNER })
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
})

describe('the row over the parts of the page (G3)', () => {
  const NONE: ReadonlySet<string> = new Set()
  const rowFor = async (userId: string | null, removedKeys = NONE) => {
    useAuthStore.setState({ user: userId ? ({ id: userId } as ReturnType<typeof useAuthStore.getState>['user']) : null })
    return (await renderHook(() => useOwnListingRow(removedKeys))).result.current
  }

  it('is there for its owner alone, until the listing is removed', async () => {
    rememberOwnNewListing('PART', { data: { id: 'p1' } }, OWNER)
    expect(await rowFor(OWNER)).toMatchObject({ type: 'own', listing: { key: 'PART:p1' } })
    expect(await rowFor('someone-else')).toBeNull()
    expect(await rowFor(null)).toBeNull()
    expect(await rowFor(OWNER, new Set(['PART:p1']))).toBeNull()
  })

  it('counts no place in the feed', () => {
    const feed = buildHomeRows([card('1', 'large')], { hasMore: true })
    const positions = feedPositions([{ type: 'own', key: 'own', listing: listing('9') }, ...feed])
    expect([...positions]).toEqual([['CAR:1', 0]])
  })
})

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
