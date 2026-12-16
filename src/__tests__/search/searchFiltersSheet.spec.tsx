import React from 'react'
import { StyleSheet } from 'react-native'
import { render, screen, fireEvent, act, waitFor, cleanup } from '@testing-library/react-native'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { router } from 'expo-router'
import { searchApi } from '../../api/search'
import { Colors } from '../../constants/colors'
import {
  SearchFiltersSheet,
  PRICE_RANGE_ERROR,
  EMPTY_SEARCH_FILTER_DRAFT,
  buildSearchFilterRouteParams,
  type SearchFilterDraft,
} from '../../screens/search/components/SearchFiltersSheet'
import type { SearchTabId } from '../../screens/search/searchTypes'

jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  router: { navigate: jest.fn(), back: jest.fn() },
}))

jest.mock('../../api/search', () => ({
  searchApi: { search: jest.fn(), autocomplete: jest.fn() },
}))

jest.mock('../../hooks/useDebounce', () => ({
  useDebounce: (val: unknown) => val,
}))

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
  MaterialCommunityIcons: 'MaterialCommunityIcons',
}))

jest.mock('../../hooks/useFilterLocations', () => ({
  useFilterLocations: (govId?: number) => ({
    governorates: [{ id: 1, nameAr: 'مسقط' }, { id: 2, nameAr: 'ظفار' }],
    wilayas:
      govId === 1
        ? [{ id: 101, nameAr: 'السيب', governorateId: 1 }]
        : govId === 2
        ? [{ id: 201, nameAr: 'صلالة', governorateId: 2 }]
        : [],
  }),
}))

/** The old app/(modals)/filters.tsx handleApply, kept here as the params contract oracle. */
function legacyApplyParams(
  draft: SearchFilterDraft,
  routeParams: { category?: string; q?: string }
): Record<string, string> {
  const minVal = draft.minPrice.trim() ? Number(draft.minPrice.trim()) : undefined
  const maxVal = draft.maxPrice.trim() ? Number(draft.maxPrice.trim()) : undefined
  const targetParams: Record<string, string> = {}
  if (routeParams.category) targetParams.category = routeParams.category
  if (routeParams.q) targetParams.q = routeParams.q
  if (minVal !== undefined && !isNaN(minVal)) targetParams.minPrice = String(minVal)
  if (maxVal !== undefined && !isNaN(maxVal)) targetParams.maxPrice = String(maxVal)
  if (draft.condition && draft.condition !== 'ALL') targetParams.condition = draft.condition
  if (draft.governorateId) targetParams.governorateId = draft.governorateId
  return targetParams
}

function renderSheet(category: SearchTabId, initialDraft: SearchFilterDraft = EMPTY_SEARCH_FILTER_DRAFT, query = 'كامري') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <SearchFiltersSheet visible onClose={jest.fn()} category={category} query={query} initialDraft={initialDraft} />
    </QueryClientProvider>
  )
}

describe('SearchFiltersSheet (D-451 §4)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(searchApi.search as jest.Mock).mockResolvedValue({ data: { items: [], meta: { total: 7, page: 1, limit: 1, totalPages: 7 } } })
  })

  afterEach(() => cleanup())

  it('shows the min > max validation message at 12, error colour, red input border, and does not navigate', async () => {
    await renderSheet('all')
    await fireEvent.changeText(screen.getByTestId('search-filter-min-price'), '500')
    await fireEvent.changeText(screen.getByTestId('search-filter-max-price'), '100')
    await act(async () => {
      fireEvent.press(screen.getByTestId('filter-sheet-apply-btn'))
    })
    const msg = screen.getByText(PRICE_RANGE_ERROR)
    expect(PRICE_RANGE_ERROR).toBe('الحد الأدنى لا يمكن أن يكون أكبر من الحد الأعلى')
    const msgStyle = StyleSheet.flatten(msg.props.style)
    expect(msgStyle.fontSize).toBe(12)
    expect(msgStyle.color).toBe(Colors.error)
    expect(StyleSheet.flatten(screen.getByTestId('search-filter-min-price').props.style).borderColor).toBe(Colors.error)
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it.each([
    [{ minPrice: '100', maxPrice: '900', condition: 'NEW', governorateId: '3' }, { category: 'cars', q: 'كامري' }],
    [{ minPrice: ' 50 ', maxPrice: '', condition: 'ALL', governorateId: '' }, { category: undefined, q: '' }],
    [{ minPrice: 'abc', maxPrice: '20', condition: 'USED', governorateId: '' }, { category: 'parts', q: 'فلتر' }],
  ])('route params are the same as the old modal for %j', (draft, ctx) => {
    expect(buildSearchFilterRouteParams(draft, ctx)).toEqual(legacyApplyParams(draft, ctx))
  })

  it('apply navigates to the search tab with the contract params', async () => {
    await renderSheet('cars')
    await fireEvent.changeText(screen.getByTestId('search-filter-min-price'), '1000')
    await act(async () => {
      fireEvent.press(screen.getByText('جديد'))
    })
    await act(async () => {
      fireEvent.press(screen.getByTestId('filter-sheet-apply-btn'))
    })
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/(tabs)/search',
      params: { category: 'cars', q: 'كامري', minPrice: '1000', condition: 'NEW' },
    })
  })

  it('shows the reset button only when a filter is set', async () => {
    await renderSheet('all')
    expect(screen.queryByTestId('reset-filter-button')).toBeNull()
    await act(async () => {
      fireEvent.press(screen.getByText('مسقط'))
    })
    expect(screen.queryByTestId('reset-filter-button')).toBeTruthy()
  })

  it('«الكل» shows «تطبيق الفلتر» and never sends a count probe', async () => {
    await renderSheet('all', { ...EMPTY_SEARCH_FILTER_DRAFT, condition: 'NEW' })
    await act(async () => {})
    expect(screen.getByText('تطبيق الفلتر')).toBeTruthy()
    expect(searchApi.search).not.toHaveBeenCalled()
  })

  it('a single vertical shows «عرض N نتيجة» from a limit=1 probe (meta.total)', async () => {
    await renderSheet('cars', { ...EMPTY_SEARCH_FILTER_DRAFT, condition: 'USED' })
    await waitFor(() => expect(screen.getByText('عرض 7 نتيجة')).toBeTruthy())
    expect(searchApi.search).toHaveBeenCalledWith(
      expect.objectContaining({ entityType: 'listings', limit: 1, page: 1, condition: 'USED', q: 'كامري' })
    )
  })

  it('wilaya is disabled before governorate, enabled after, and resets when governorate changes (D-453 §5)', async () => {
    await renderSheet('cars', EMPTY_SEARCH_FILTER_DRAFT)
    expect(screen.getByTestId('search-filter-wilaya-disabled')).toBeTruthy()
    expect(screen.getByText('شبه جديد')).toBeTruthy()
    expect(screen.getByText('للبيع')).toBeTruthy()
    expect(screen.getByText('للإيجار')).toBeTruthy()

    await act(async () => {
      fireEvent.press(screen.getByText('مسقط'))
    })
    await waitFor(() => expect(screen.queryByTestId('search-filter-wilaya-disabled')).toBeNull())
    expect(screen.getByText('السيب')).toBeTruthy()

    await act(async () => {
      fireEvent.press(screen.getByText('السيب'))
      fireEvent.press(screen.getByText('ظفار'))
    })
    expect(screen.queryByText('السيب')).toBeNull()
    expect(screen.getByText('صلالة')).toBeTruthy()
    await act(async () => {
      fireEvent.press(screen.getByText('تطبيق الفلتر'))
    })
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/(tabs)/search',
      params: { category: 'cars', q: 'كامري', governorateId: '2' },
    })
  })

  it('parts offers the part conditions: new, used and refurbished, with no like-new', async () => {
    await renderSheet('parts', EMPTY_SEARCH_FILTER_DRAFT)
    expect(screen.getByText('جديد')).toBeTruthy()
    expect(screen.getByText('مستعمل')).toBeTruthy()
    expect(screen.getByText('مجدد')).toBeTruthy()
    expect(screen.queryByText('شبه جديد')).toBeNull()
  })

  it('equipment offers the equipment condition words', async () => {
    await renderSheet('equipment', EMPTY_SEARCH_FILTER_DRAFT)
    for (const word of ['جديدة', 'شبه جديدة', 'مستعملة', 'تحتاج صيانة بسيطة', 'حالة متوسطة', 'للصيانة أو قطع غيار']) {
      expect(screen.getByText(word)).toBeTruthy()
    }
    expect(screen.queryByText('جديد')).toBeNull()
  })

  it('«الكل» offers only the conditions every section has: new and used', async () => {
    await renderSheet('all', EMPTY_SEARCH_FILTER_DRAFT)
    expect(screen.getByText('جديد')).toBeTruthy()
    expect(screen.getByText('مستعمل')).toBeTruthy()
    expect(screen.queryByText('شبه جديد')).toBeNull()
  })

  it('the count probe drops a condition the section does not have', async () => {
    await renderSheet('parts', { ...EMPTY_SEARCH_FILTER_DRAFT, condition: 'LIKE_NEW' })
    await waitFor(() => expect(searchApi.search).toHaveBeenCalled())
    expect((searchApi.search as jest.Mock).mock.calls[0][0]).not.toHaveProperty('condition')
  })

  it('hides listingType and condition on unsupported verticals (buses/services)', async () => {
    await renderSheet('buses', EMPTY_SEARCH_FILTER_DRAFT)
    expect(screen.queryByText('نوع الإعلان')).toBeNull()
    expect(screen.queryByText('شبه جديد')).toBeNull()
  })
})
