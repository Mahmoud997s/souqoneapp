/**
 * Contract test against the backend's real search hits (F6).
 *
 * The backend (souqOneOm) builds one search hit per vertical from its real search code and commits
 * them as JSON in apps/api/contract-fixtures/search-hits/<index>.json, each with a `guest` and an
 * `owner` view. This repo keeps a copy in ./backend-search-hits, so the suite always runs (never
 * skipped), and Mobile CI fails when that copy differs from backend main. A renamed or removed
 * backend field therefore fails here instead of silently breaking the cards.
 */
import React from 'react'
import { readFileSync, readdirSync } from 'fs'
import { join } from 'path'
import { render, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SEARCH_ENTITY_TYPES, SEARCH_TYPES, resolveSearchHitType, type SearchEntityType } from '../../screens/search/searchTypes'
import { isOwnListing } from '../../utils/isOwnListing'
import { useAuthStore } from '../../store/authStore'

jest.mock('expo-image', () => ({ Image: () => <></> }))
jest.mock('expo-blur', () => ({ BlurView: ({ children }: { children: React.ReactNode }) => <>{children}</> }))
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
}))
jest.mock('../../api/favorites', () => ({
  favoritesApi: {
    add: jest.fn(),
    getAll: jest.fn().mockResolvedValue({ data: [] }),
  },
}))
jest.mock('../../store/authStore', () => ({ useAuthStore: jest.fn() }))

const FIXTURES_DIR = join(__dirname, 'backend-search-hits')
const VIEWER = 'viewer-1'

interface Ref { nameAr: string }
interface BackendHit {
  id: string
  title: string
  _entityType: string
  isOwn: boolean
  governorateRef: Ref | null
  wilayaRef: Ref | null
  images?: { url: string }[]
  _count?: { images: number }
  seller?: { isVerified: boolean }
  user?: { isVerified: boolean; displayName?: string | null; avatarUrl?: string | null }
  price?: number | null
  dailyPrice?: number | null
  priceFrom?: number | null
  dailyRate?: number | null
  isOnline?: boolean
  isAvailableForWork?: boolean
  createdAt?: number
}
interface Fixture { guest: BackendHit; owner: BackendHit }

/** The backend field each vertical's card price comes from, for the fixture row of that vertical. */
const PRICE_FIELD: Record<SearchEntityType, keyof BackendHit> = {
  listings: 'price',
  parts: 'price',
  buses: 'dailyPrice',
  equipment: 'price',
  services: 'priceFrom',
  operators: 'dailyRate',
}

function load(type: SearchEntityType): Fixture {
  return JSON.parse(readFileSync(join(FIXTURES_DIR, `${type}.json`), 'utf8')) as Fixture
}

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('backend search hits contract (F6)', () => {
  beforeEach(() => {
    jest.mocked(useAuthStore).mockReturnValue({ isLoggedIn: true, user: { id: VIEWER } } as never)
  })
  afterEach(cleanup)

  it('the backend sends exactly the verticals the search registry knows', () => {
    const files = readdirSync(FIXTURES_DIR).filter((f) => f.endsWith('.json')).sort()
    expect(files).toEqual(SEARCH_ENTITY_TYPES.map((type) => `${type}.json`).sort())
  })

  it.each(SEARCH_ENTITY_TYPES)('%s: the hit maps to a full card', (type) => {
    const { guest } = load(type)
    expect(resolveSearchHitType(guest)).toBe(type)

    const card = SEARCH_TYPES[type].mapHit(guest)
    expect(card.id).toBe(guest.id)
    expect(card.title).toBe(guest.title)
    expect(typeof guest[PRICE_FIELD[type]]).toBe('number')
    expect(card.price).toBe(guest[PRICE_FIELD[type]])
    expect(guest.governorateRef?.nameAr).toBeTruthy()
    expect(guest.wilayaRef?.nameAr).toBeTruthy()
    expect(card.governorate).toBe(`${guest.governorateRef?.nameAr}، ${guest.wilayaRef?.nameAr}`)
    expect(card.isVerified).toBe((guest.seller ?? guest.user)?.isVerified)

    if (type === 'operators') {
      expect(card.sellerName).toBe(guest.user?.displayName)
      expect(card.sellerAvatarUrl).toBe(guest.user?.avatarUrl)
      // TASK 4b: the hit carries the owner's presence and availability switch for the card pills.
      expect(typeof guest.isOnline).toBe('boolean')
      expect(typeof guest.isAvailableForWork).toBe('boolean')
      expect(card.isOnline).toBe(guest.isOnline)
      expect(card.isAvailableForWork).toBe(guest.isAvailableForWork)
      // Search hits send epoch milliseconds; the card keeps an ISO time like every other row.
      expect(card.createdAt).toBe(new Date(guest.createdAt ?? Number.NaN).toISOString())
    } else {
      expect(guest.images?.[0]?.url).toBeTruthy()
      expect(card.images).toEqual([guest.images?.[0]?.url])
      expect(card.imageCount).toBe(guest._count?.images)
    }
  })

  it.each(SEARCH_ENTITY_TYPES)('%s: isOwn decides ownership for guest and owner views', (type) => {
    const { guest, owner } = load(type)
    expect(guest.isOwn).toBe(false)
    expect(owner.isOwn).toBe(true)
    expect(isOwnListing(SEARCH_TYPES[type].mapHit(guest), VIEWER)).toBe(false)
    expect(isOwnListing(SEARCH_TYPES[type].mapHit(owner), VIEWER)).toBe(true)
  })

  it.each(SEARCH_ENTITY_TYPES)('%s: the search card renders its headline from the hit', async (type) => {
    const { guest } = load(type)
    // The operator card leads with the person's name; every other card leads with the listing title.
    const headline = type === 'operators' ? guest.user?.displayName : guest.title
    expect(headline).toBeTruthy()
    // Typed as the config's contract (SearchTypeConfig.renderCard), not the union of each card's element.
    const element: React.ReactElement = SEARCH_TYPES[type].renderCard({
      item: SEARCH_TYPES[type].mapHit(guest),
      onPress: jest.fn(),
      windowWidth: 390,
    })
    const view = await render(element, { wrapper })
    // A card reads itself out as one label, so its words are hidden from screen readers.
    expect(view.getAllByText(headline as string, { includeHiddenElements: true }).length).toBeGreaterThan(0)
  })
})
