import React from 'react'
import { render, waitFor, act, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SearchScreen } from '../../screens/search/SearchScreen'
import { searchApi, type SearchParams } from '../../api/search'
import { buildSearchActiveChips } from '../../screens/search/searchActiveChips'
import {
  buildSearchCountProbeParams,
  EMPTY_SEARCH_FILTER_DRAFT,
} from '../../screens/search/components/SearchFiltersSheet'

/**
 * Copied from souqone/souqOneOm main 7b4e324 (apps/api/src/search/dto/search-query.dto.ts,
 * class SearchQueryDto). The backend ValidationPipe uses forbidNonWhitelisted: any other key -> 400.
 */
const BACKEND_SEARCH_DTO_KEYS = [
  'q', 'entityType', 'view', 'minPrice', 'maxPrice', 'category', 'governorateId', 'wilayaId',
  'make', 'condition', 'listingType', 'sortBy', 'page', 'limit',
]
const BACKEND_ENTITY_TYPES = ['listings', 'parts', 'services', 'jobs', 'buses', 'equipment', 'operators']
const BACKEND_CONDITIONS = ['NEW', 'USED', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR', 'REFURBISHED']
const BACKEND_SORT_BY = ['price:asc', 'price:desc', 'newest', 'createdAt:desc']

let mockParams: Record<string, string> = {}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
}))

jest.mock('../../api/search', () => ({
  searchApi: { search: jest.fn(), autocomplete: jest.fn() },
}))

jest.mock('../../hooks/useSearchHistory', () => ({
  useSearchHistory: () => ({ history: [], addSearch: jest.fn(), removeSearch: jest.fn(), clearHistory: jest.fn() }),
}))

jest.mock('../../hooks/useDebounce', () => ({
  useDebounce: (val: unknown) => val,
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

jest.mock('../../screens/search/components/SearchCategoryTabs', () => ({
  SearchCategoryTabs: () => null,
}))

jest.mock('../../screens/search/components/SearchEmptyState', () => ({
  SearchEmptyState: () => null,
}))

jest.mock('../../screens/search/components/SearchCardDispatcher', () => ({
  SearchCardDispatcher: () => null,
}))

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <SearchScreen />
    </QueryClientProvider>
  )
}

function expectWithinDto(params: SearchParams) {
  Object.keys(params).forEach((key) => expect(BACKEND_SEARCH_DTO_KEYS).toContain(key))
  if (params.entityType) expect(BACKEND_ENTITY_TYPES).toContain(params.entityType)
  if (params.condition) expect(BACKEND_CONDITIONS).toContain(params.condition)
  if (params.sortBy) expect(BACKEND_SORT_BY).toContain(params.sortBy)
  if (params.limit !== undefined) expect(params.limit).toBeLessThanOrEqual(50)
}

describe('Filter badge = active chips (D-451 §1)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(searchApi.search as jest.Mock).mockImplementation((p?: SearchParams) =>
      Promise.resolve(
        p?.view === 'sections'
          ? { data: { sections: [], meta: { processingTimeMs: 1 } } }
          : { data: { items: [], meta: { total: 0, totalPages: 1 } } }
      )
    )
    ;(searchApi.autocomplete as jest.Mock).mockResolvedValue({ data: [] })
  })

  afterEach(() => cleanup())

  it.each([
    [{ category: 'cars', minPrice: '100', maxPrice: '900', condition: 'NEW', governorateId: '1' }, 5],
    [{ category: 'cars', listingType: 'RENTAL', condition: 'LIKE_NEW', governorateId: '1', wilayaId: '2' }, 5],
    // Unknown governorate id: no chip, so it must not be counted on the badge either.
    [{ category: 'parts', minPrice: '50', governorateId: '999' }, 2],
    // Unknown category from a deep link: ignored, no chip.
    [{ category: 'jobs', condition: 'USED' }, 1],
  ])('badge number equals rendered chips for %j', async (params, expected) => {
    mockParams = params
    const { getByTestId, queryAllByTestId } = await renderScreen()
    await act(async () => {})
    const chips = queryAllByTestId(/^search-active-chip-(?!remove)/)
    expect(chips).toHaveLength(expected)
    expect(getByTestId('browse-header-filter-badge-text').props.children).toBe(chips.length)
  })

  it('category chip appears for any tab other than «الكل»', () => {
    expect(buildSearchActiveChips({ category: 'all' })).toHaveLength(0)
    expect(buildSearchActiveChips({ category: 'operators' }).map((c) => c.key)).toEqual(['category'])
  })
})

describe('Mobile search params are a subset of the backend DTO (D-451 §4, D-453 §5)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(searchApi.search as jest.Mock).mockImplementation((p?: SearchParams) =>
      Promise.resolve(
        p?.view === 'sections'
          ? { data: { sections: [], meta: { processingTimeMs: 1 } } }
          : { data: { items: [], meta: { total: 0, totalPages: 1 } } }
      )
    )
    ;(searchApi.autocomplete as jest.Mock).mockResolvedValue({ data: [] })
  })

  afterEach(() => cleanup())

  it('the results request with every filter set stays inside the DTO whitelist', async () => {
    mockParams = {
      q: 'كامري',
      category: 'cars',
      minPrice: '1',
      maxPrice: '9',
      condition: 'LIKE_NEW',
      listingType: 'RENTAL',
      governorateId: '2',
      wilayaId: '10',
    }
    await renderScreen()
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    const sent = (searchApi.search as jest.Mock).mock.calls[0][0] as SearchParams
    expect(sent.entityType).toBe('listings')
    expect(sent.listingType).toBe('RENTAL')
    expect(sent.wilayaId).toBe(10)
    expect(sent.condition).toBe('LIKE_NEW')
    expectWithinDto(sent)
  })

  it('the «الكل» sections request sends view=sections and stays inside the DTO whitelist', async () => {
    mockParams = { q: 'كامري', category: 'all' }
    await renderScreen()
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    const sent = (searchApi.search as jest.Mock).mock.calls[0][0] as SearchParams
    expect(sent.view).toBe('sections')
    expect(sent.entityType).toBeUndefined()
    expectWithinDto(sent)
  })

  it('a deep link `?category=jobs` never sends entityType jobs', async () => {
    mockParams = { q: 'سائق', category: 'jobs' }
    await renderScreen()
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    const sent = (searchApi.search as jest.Mock).mock.calls[0][0] as SearchParams
    expect(sent.entityType).toBeUndefined()
    expectWithinDto(sent)
  })

  it('a condition the tab does not have is not sent: like-new on parts', async () => {
    mockParams = { q: 'فلتر', category: 'parts', condition: 'LIKE_NEW' }
    await renderScreen()
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    const sent = (searchApi.search as jest.Mock).mock.calls.at(-1)[0] as SearchParams
    expect(sent).not.toHaveProperty('condition')
  })

  it('refurbished is sent on parts', async () => {
    mockParams = { q: 'فلتر', category: 'parts', condition: 'REFURBISHED' }
    await renderScreen()
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    const sent = (searchApi.search as jest.Mock).mock.calls.at(-1)[0] as SearchParams
    expect(sent.condition).toBe('REFURBISHED')
  })

  it('the filters sheet count probe stays inside the DTO whitelist', () => {
    const probe = buildSearchCountProbeParams(
      { minPrice: '5', maxPrice: '50', condition: 'LIKE_NEW', listingType: 'SALE', governorateId: '3', wilayaId: '17' },
      { category: 'equipment', q: 'حفار' }
    )
    expect(probe).not.toBeNull()
    expectWithinDto(probe as SearchParams)
    expect(buildSearchCountProbeParams(EMPTY_SEARCH_FILTER_DRAFT, { category: 'all' })).toBeNull()
  })
})
