import React from 'react'
import { render, fireEvent, waitFor, act, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SearchScreen } from '../../screens/search/SearchScreen'
import { SearchCardDispatcher } from '../../screens/search/components/SearchCardDispatcher'
import {
  SearchFiltersSheet,
  EMPTY_SEARCH_FILTER_DRAFT,
  buildSearchFilterRouteParams,
} from '../../screens/search/components/SearchFiltersSheet'
import { buildSearchActiveChips } from '../../screens/search/searchActiveChips'
import { searchHitKey } from '../../screens/search/searchTypes'
import { searchApi, type SearchParams } from '../../api/search'

let mockParams: Record<string, string> = {}

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), back: jest.fn() }),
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

jest.mock('../../hooks/useFilterLocations', () => ({
  useFilterLocations: (govId?: number) => ({
    governorates: [{ id: 1, nameAr: 'مسقط' }],
    wilayas: govId === 1 ? [{ id: 101, nameAr: 'السيب', governorateId: 1 }] : [],
  }),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}))

// Real backend document fixtures copied from souqone/souqOneOm apps/api/src/search/search-documents.ts (7b4e324)
const REAL_DOCS = {
  listings: {
    id: 'car-1',
    title: 'سكودا أوكتافيا RS',
    slug: 'skoda-octavia',
    description: 'سيارة نظيفة',
    make: 'Skoda',
    model: 'Octavia',
    year: 2025,
    mileage: 0,
    fuelType: 'PETROL',
    transmission: 'AUTOMATIC',
    condition: 'NEW',
    listingType: 'SALE',
    price: 18000,
    dailyPrice: null,
    monthlyPrice: null,
    currency: 'OMR',
    isPriceNegotiable: true,
    withDriver: false,
    isPremium: false,
    status: 'ACTIVE',
    viewCount: 30,
    createdAt: 1794589366038,
    governorateId: 1,
    wilayaId: 101,
    governorateRef: { id: 1, nameAr: 'مسقط' },
    wilayaRef: { id: 101, nameAr: 'السيب' },
    images: [{ url: 'https://img/car.jpg' }],
    imageUrl: 'https://img/car.jpg',
    _count: { images: 5 },
    seller: { isVerified: true },
    isOwn: false,
    _entityType: 'listings',
  },
  parts: {
    id: 'part-1',
    title: 'زيت محركات 20W-50',
    slug: 'oil-20w50',
    description: 'زيت أصلي',
    partCategory: 'OILS',
    condition: 'NEW',
    partNumber: '20W-50',
    compatibleMakes: ['all'],
    compatibleModels: [],
    yearFrom: 2021,
    yearTo: 2027,
    price: 50,
    currency: 'OMR',
    isPriceNegotiable: true,
    isOriginal: true,
    hasWarranty: true,
    warrantyDuration: 'SIX_MONTHS',
    quantity: 'TWO_TO_FIVE',
    compatibleVehicleTypes: ['CAR'],
    status: 'ACTIVE',
    createdAt: 1788288862760,
    governorateId: 1,
    wilayaId: 101,
    governorateRef: { id: 1, nameAr: 'مسقط' },
    wilayaRef: { id: 101, nameAr: 'السيب' },
    images: [{ url: 'https://img/part.jpg' }],
    imageUrl: 'https://img/part.jpg',
    _count: { images: 2 },
    seller: { isVerified: true },
    isOwn: false,
    _entityType: 'parts',
  },
  buses: {
    id: 'bus-rent-1',
    title: 'باص كوستر للإيجار',
    slug: 'coaster-rent',
    description: 'باص سياحي',
    busListingType: 'BUS_RENT',
    busType: 'COASTER',
    make: 'Toyota',
    model: 'Coaster',
    year: 2024,
    condition: 'USED',
    mileage: 15000,
    transmission: 'AUTOMATIC',
    capacity: 30,
    price: 0,
    dailyPrice: 120,
    monthlyPrice: 2000,
    currency: 'OMR',
    isPriceNegotiable: true,
    withDriver: true,
    isPremium: false,
    status: 'ACTIVE',
    viewCount: 14,
    createdAt: 1794588724281,
    governorateId: 3,
    wilayaId: 17,
    governorateRef: { id: 3, nameAr: 'مسندم' },
    wilayaRef: { id: 17, nameAr: 'خصب' },
    images: [{ url: 'https://img/bus.jpg' }],
    imageUrl: 'https://img/bus.jpg',
    _count: { images: 6 },
    user: { isVerified: true },
    isOwn: false,
    _entityType: 'buses',
  },
  equipment: {
    id: 'eq-1',
    title: 'مولد ديزل صناعي',
    slug: 'gen-1',
    description: 'مولد كهرباء',
    equipmentType: 'GENERATOR',
    listingType: 'EQUIPMENT_SALE',
    make: 'Cummins',
    model: 'KC-1100',
    year: 2026,
    condition: 'NEW',
    hoursUsed: null,
    price: 2400,
    dailyPrice: null,
    monthlyPrice: null,
    budgetMin: null,
    budgetMax: null,
    currency: 'OMR',
    isPriceNegotiable: true,
    isPremium: false,
    status: 'ACTIVE',
    viewCount: 1,
    createdAt: 1794586781595,
    governorateId: 3,
    wilayaId: 17,
    governorateRef: { id: 3, nameAr: 'مسندم' },
    wilayaRef: { id: 17, nameAr: 'خصب' },
    images: [{ url: 'https://img/eq.jpg' }],
    imageUrl: 'https://img/eq.jpg',
    _count: { images: 3 },
    user: { isVerified: true },
    isOwn: false,
    _entityType: 'equipment',
  },
  services: {
    id: 'srv-1',
    title: 'تركيب شاشات سيارات',
    slug: 'screen-install',
    description: 'خدمة متنقلة',
    serviceType: 'ACCESSORIES_INSTALL',
    providerName: 'ورشة النور',
    providerType: 'MOBILE',
    priceFrom: 20,
    currency: 'OMR',
    isHomeService: true,
    status: 'ACTIVE',
    createdAt: 1794590004282,
    governorateId: 6,
    wilayaId: 33,
    governorateRef: { id: 6, nameAr: 'شمال الباطنة' },
    wilayaRef: { id: 33, nameAr: 'صحار' },
    images: [{ url: 'https://img/srv.jpg' }],
    imageUrl: 'https://img/srv.jpg',
    _count: { images: 1 },
    user: { isVerified: true },
    isOwn: false,
    _entityType: 'services',
  },
  operators: {
    id: 'op-1',
    title: 'فني معدات ماهر',
    slug: 'tech-op',
    description: 'خبرة 5 سنوات',
    operatorType: 'TECHNICIAN',
    experienceYears: 5,
    dailyRate: 15,
    hourlyRate: null,
    currency: 'OMR',
    isPriceNegotiable: true,
    profileImageUrl: null,
    status: 'ACTIVE',
    viewCount: 5,
    createdAt: 1794757336934,
    governorateId: 1,
    wilayaId: 2,
    governorateRef: { id: 1, nameAr: 'مسقط' },
    wilayaRef: { id: 2, nameAr: 'مطرح' },
    user: { displayName: 'علي الحارثي', avatarUrl: null, isVerified: true },
    isOwn: false,
    _entityType: 'operators',
  },
}

function renderScreen() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={qc}>
      <SearchScreen />
    </QueryClientProvider>
  )
}

describe('D-453: Sections for «الكل», Mapper Reuse & Filters', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockParams = {}
    ;(searchApi.autocomplete as jest.Mock).mockResolvedValue({ data: [] })
  })

  afterEach(() => cleanup())

  it('sections: unknown shape triggers error state; never crashes', async () => {
    mockParams = { q: 'سيارة' }
    ;(searchApi.search as jest.Mock).mockResolvedValue({ data: { unexpected: true } })
    const { getByTestId } = await renderScreen()
    await waitFor(() => expect(getByTestId('search-results-error')).toBeTruthy())
  })

  it('sections: headers show real totals, empty sections hidden, «عرض الكل» switches tab, view=sections sent only for «الكل»', async () => {
    mockParams = { q: 'عمان' }
    ;(searchApi.search as jest.Mock).mockImplementation((p?: SearchParams) => {
      if (p?.view === 'sections') {
        return Promise.resolve({
          data: {
            sections: [
              { entityType: 'listings', items: [REAL_DOCS.listings], total: 12 },
              { entityType: 'parts', items: [], total: 0 },
              { entityType: 'buses', items: [REAL_DOCS.buses], total: 5 },
              { entityType: 'jobs', items: [{ id: 'j1', title: 'Job', _entityType: 'jobs' }], total: 3 },
            ],
            meta: { processingTimeMs: 4 },
          },
        })
      }
      return Promise.resolve({
        data: { items: [REAL_DOCS.listings], meta: { total: 12, page: 1, limit: 20, totalPages: 1 } },
      })
    })

    const { getByText, getByTestId, queryByTestId, queryByText } = await renderScreen()

    await waitFor(() => expect(getByTestId('search-sections-list')).toBeTruthy())
    expect(getByText('سيارات (12)')).toBeTruthy()
    expect(getByText('باصات (5)')).toBeTruthy()
    // Empty section and jobs section are not rendered
    expect(queryByTestId('search-section-header-parts')).toBeNull()
    expect(queryByTestId('search-section-header-jobs')).toBeNull()
    expect(queryByText('Job')).toBeNull()

    // First call used view=sections
    expect((searchApi.search as jest.Mock).mock.calls[0][0]).toEqual(
      expect.objectContaining({ view: 'sections', q: 'عمان' })
    )

    // Tap «عرض الكل» for cars -> switches to single-vertical tab without view=sections
    fireEvent.press(getByTestId('search-section-view-all-listings'))
    await waitFor(() => expect((searchApi.search as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(2))
    const secondParams = (searchApi.search as jest.Mock).mock.calls[1][0] as SearchParams
    expect(secondParams.entityType).toBe('listings')
    expect(secondParams.view).toBeUndefined()
  })

function renderDispatcher(item: unknown) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={qc}>
      <SearchCardDispatcher item={item} />
    </QueryClientProvider>
  )
}

  it.each(['listings', 'parts', 'buses', 'equipment', 'services', 'operators'] as const)(
    'renders %s through its mapper from real doc fixture',
    async (key) => {
      const { toJSON } = await renderDispatcher(REAL_DOCS[key])
      expect(toJSON()).not.toBeNull()
    }
  )

  it('rent bus shows / يوم; operators full-width; jobs/unknown render null', async () => {
    // Rent bus shows daily price with / يوم
    const busRender = await renderDispatcher(REAL_DOCS.buses)
    expect(JSON.stringify(busRender.toJSON())).toContain('/ يوم')

    // Operator renders full-width without the 0.65 wrapper
    const opRender = await renderDispatcher(REAL_DOCS.operators)
    expect(opRender.queryByTestId('search-operator-card-wrapper')).toBeNull()

    // Jobs and unknown render nothing
    const jobRender = await renderDispatcher({ id: 'j1', title: 'سائق', _entityType: 'jobs' })
    expect(jobRender.toJSON()).toBeNull()

    const unkRender = await renderDispatcher({ id: 'u1', title: 'X', _entityType: 'unknown_xyz' })
    expect(unkRender.toJSON()).toBeNull()
  })

  it('keys are unique across sections even if two verticals share the same id', () => {
    const k1 = searchHitKey({ id: 'same-1', _entityType: 'listings' })
    const k2 = searchHitKey({ id: 'same-1', _entityType: 'buses' })
    expect(k1).toBe('listings:same-1')
    expect(k2).toBe('buses:same-1')
    expect(k1).not.toBe(k2)
  })

  it('new filters: route params and active chips include listingType, wilayaId, and LIKE_NEW', () => {
    const routeParams = buildSearchFilterRouteParams(
      { minPrice: '100', maxPrice: '500', condition: 'LIKE_NEW', listingType: 'RENTAL', governorateId: '1', wilayaId: '101' },
      { category: 'cars', q: 'كامري' }
    )
    expect(routeParams).toEqual({
      category: 'cars',
      q: 'كامري',
      minPrice: '100',
      maxPrice: '500',
      condition: 'LIKE_NEW',
      listingType: 'RENTAL',
      governorateId: '1',
      wilayaId: '101',
    })

    const chips = buildSearchActiveChips({
      category: 'cars',
      condition: 'LIKE_NEW',
      listingType: 'RENTAL',
      governorateId: 1,
      wilayaId: 101,
      wilayaName: 'السيب',
    })
    expect(chips.map((c) => c.key)).toEqual(['category', 'governorateId', 'wilayaId', 'condition', 'listingType'])
  })
})
