import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, router } from 'expo-router'
import { searchApi, EntityType, SortBy, SearchParams } from '../api/search'
import type { UnifiedCardItem } from '../types/unified-card.types'
import { useDebounce } from './useDebounce'
import { useSearchHistory } from './useSearchHistory'
import { useFilterLocations } from './useFilterLocations'
import { itemsOfPages } from '../utils/pagedItems'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { searchQueryKeys } from './searchQueryKeys'
import {
  ALL_SEARCH_TAB_ID,
  SEARCH_TYPES,
  entityTypeForTab,
  parseSearchTabParam,
  supportsSearchFilter,
  type SearchEntityType,
  type SearchTabId,
} from '../utils/search/searchTypes'
import { searchCards } from '../utils/search/searchCards'
import { buildSearchActiveChips, type SearchChipKey } from '../utils/search/searchActiveChips'
import { searchConditionFor } from '../utils/search/searchConditions'
import { trackFeedEvent } from '../features/home/events/feedEventsQueue'
import { filterApplyEvent, searchEvent } from '../features/home/events/searchEvents'

export interface SearchSection {
  entityType: SearchEntityType
  title: string
  total: number
  data: UnifiedCardItem[]
}

/**
 * Strictly parses `{ sections: [{ entityType, items, total }], meta }` (D-453 §1).
 * Throws on any unknown/malformed shape so React Query surfaces the error state cleanly.
 * Drops non-registry entity types (e.g. `jobs`).
 */
export function parseSearchSectionsEnvelope(raw: unknown): SearchSection[] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Invalid search sections response')
  }
  const sectionsRaw = (raw as Record<string, unknown>).sections
  if (!Array.isArray(sectionsRaw)) {
    throw new Error('Invalid search sections response: missing sections array')
  }
  const out: SearchSection[] = []
  for (const entry of sectionsRaw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error('Invalid search section entry')
    }
    const rec = entry as Record<string, unknown>
    if (
      typeof rec.entityType !== 'string' ||
      !Array.isArray(rec.items) ||
      typeof rec.total !== 'number' ||
      !Number.isFinite(rec.total)
    ) {
      throw new Error('Invalid search section entry fields')
    }
    if (!Object.prototype.hasOwnProperty.call(SEARCH_TYPES, rec.entityType)) {
      continue
    }
    const entityType = rec.entityType as SearchEntityType
    out.push({
      entityType,
      title: SEARCH_TYPES[entityType].label,
      total: rec.total,
      data: searchCards(rec.items),
    })
  }
  return out
}

/**
 * Normalizes legacy `{ data: [...] }` envelopes to `{ items: [...] }` while
 * preserving strict `parseListEnvelope` validation on invalid/malformed shapes.
 */
export function normalizeSearchEnvelope(raw: unknown): unknown {
  if (
    raw !== null &&
    typeof raw === 'object' &&
    !Array.isArray(raw) &&
    !('items' in raw) &&
    Array.isArray((raw as Record<string, unknown>).data)
  ) {
    const record = raw as Record<string, unknown>
    return { ...record, items: record.data }
  }
  return raw
}

/** Search tab ids, derived from the search type registry (D-451 §2). */
export type CategoryFilterType = SearchTabId

export function useSearchLogic() {
  const params = useLocalSearchParams()
  const { history, addSearch, removeSearch, clearHistory } = useSearchHistory()

  // Search Query
  const [query, setQuery] = useState<string>((params.q as string) || '')
  const debouncedQuery = useDebounce(query, 350)

  // Autocomplete fast debounce
  const debouncedAutocompleteQuery = useDebounce(query, 200)

  // Category Entity Filter
  // Deep-link values are whitelisted against the registry: `?category=jobs` falls back to «الكل».
  const initialCategory = parseSearchTabParam(params.category || params.entityType)
  const [category, setCategory] = useState<CategoryFilterType>(initialCategory)

  // Sorting
  const [sortBy, setSortBy] = useState<SortBy>('newest')

  // Sync URL params to local state on navigation
  useEffect(() => {
    if (typeof params.q === 'string' && params.q !== query) {
      setQuery(params.q)
    }
  }, [params.q])

  useEffect(() => {
    const navCategory = parseSearchTabParam(params.category || params.entityType)
    if (navCategory !== category) {
      setCategory(navCategory)
    }
  }, [params.category, params.entityType])

  // Numeric, Condition, ListingType & Location Filters from URL params or local state
  const minPrice = params.minPrice ? Number(params.minPrice) : undefined
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined
  const condition = searchConditionFor(category, params.condition as string | undefined)
  const dealType = typeof params.dealType === 'string' ? params.dealType : undefined
  const availableNow = params.availableNow === 'true' && supportsSearchFilter(category, 'availableNow')
  const governorateId = params.governorateId ? Number(params.governorateId) : undefined
  const wilayaId =
    governorateId !== undefined && params.wilayaId ? Number(params.wilayaId) : undefined

  const { wilayas } = useFilterLocations(
    governorateId !== undefined && wilayaId !== undefined ? governorateId : undefined,
    false
  )
  const wilayaName = useMemo(
    () => (wilayaId !== undefined ? wilayas.find((w) => w.id === wilayaId)?.nameAr : undefined),
    [wilayas, wilayaId]
  )

  // Active filter chips (excluding search text): the badge number is chips.length (D-451 §1, D-453 §5)
  const activeChips = useMemo(
    () =>
      buildSearchActiveChips({
        category,
        minPrice,
        maxPrice,
        condition,
        dealType,
        availableNow,
        governorateId,
        wilayaId,
        wilayaName,
      }),
    [category, minPrice, maxPrice, condition, dealType, availableNow, governorateId, wilayaId, wilayaName]
  )
  const activeFiltersCount = activeChips.length

  // Smart home events (contract section 7): a changed set of filters on one
  // section's tab. Not on the first render, which only shows what was opened.
  // Nothing leaves the device unless the smart home flag turned the queue on.
  const filterEvent = useMemo(
    () => filterApplyEvent(category, { minPrice, maxPrice, condition, governorateId, wilayaId }),
    [category, minPrice, maxPrice, condition, governorateId, wilayaId]
  )
  const filterSignature = filterEvent ? JSON.stringify(filterEvent) : null
  const lastFilterSignature = useRef(filterSignature)
  useEffect(() => {
    if (filterSignature === lastFilterSignature.current) return
    lastFilterSignature.current = filterSignature
    if (filterEvent) trackFeedEvent(filterEvent)
  }, [filterSignature, filterEvent])

  // Whether user has entered any search or filter criteria
  const hasActiveCriteria = useMemo(() => {
    return Boolean(
      query.trim() ||
      category !== ALL_SEARCH_TAB_ID ||
      minPrice !== undefined ||
      maxPrice !== undefined ||
      condition !== undefined ||
      (dealType && dealType !== 'ALL' && supportsSearchFilter(category, 'dealType')) ||
      availableNow ||
      governorateId !== undefined
    )
  }, [query, category, minPrice, maxPrice, condition, dealType, availableNow, governorateId])

  // Autocomplete Query
  const shouldFetchAutocomplete = Boolean(query.trim().length >= 2 && query !== debouncedQuery)
  const {
    data: autocompleteSuggestions = [],
    isError: isAutocompleteError,
    error: autocompleteError,
    refetch: refetchAutocomplete,
    isRefetching: isRefetchingAutocomplete,
    isFetching: isFetchingAutocomplete,
  } = useQuery<string[]>({
    queryKey: [...searchQueryKeys.autocomplete(), debouncedAutocompleteQuery],
    queryFn: async () => {
      if (!debouncedAutocompleteQuery || debouncedAutocompleteQuery.trim().length < 2) return []
      const res = await searchApi.autocomplete(debouncedAutocompleteQuery.trim(), 6)
      const { items } = parseListEnvelope<unknown>(normalizeSearchEnvelope(res.data))
      return items
        .map((item) => {
          if (typeof item === 'string') return item
          if (item && typeof item === 'object') {
            const obj = item as { title?: unknown; name?: unknown }
            if (typeof obj.title === 'string') return obj.title
            if (typeof obj.name === 'string') return obj.name
          }
          return ''
        })
        .filter((t) => Boolean(t && t.trim()))
    },
    enabled: Boolean(debouncedAutocompleteQuery && debouncedAutocompleteQuery.trim().length >= 2),
    staleTime: 60 * 1000,
  })

  // Map category to API entityType
  const resolvedEntityType: EntityType | undefined = useMemo(() => entityTypeForTab(category), [category])
  const isSectionsView = category === ALL_SEARCH_TAB_ID

  // Main Search Query («الكل» uses view=sections; single vertical uses infinite paging)
  const {
    data,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: isSectionsView
      ? [...searchQueryKeys.sections(), debouncedQuery, minPrice, maxPrice, condition, dealType, governorateId, wilayaId, sortBy]
      : [...searchQueryKeys.results(), debouncedQuery, resolvedEntityType, minPrice, maxPrice, condition, dealType, availableNow, governorateId, wilayaId, sortBy],
    queryFn: async ({ pageParam = 1 }) => {
      const searchParams: SearchParams = { sortBy }

      if (isSectionsView) {
        searchParams.view = 'sections'
      } else {
        searchParams.page = pageParam
        searchParams.limit = 20
        if (resolvedEntityType) {
          searchParams.entityType = resolvedEntityType
        }
      }

      if (debouncedQuery.trim()) {
        searchParams.q = debouncedQuery.trim()
      }
      if (minPrice !== undefined) {
        searchParams.minPrice = minPrice
      }
      if (maxPrice !== undefined) {
        searchParams.maxPrice = maxPrice
      }
      if (condition) {
        searchParams.condition = condition
      }
      if (dealType && dealType !== 'ALL' && supportsSearchFilter(category, 'dealType')) {
        searchParams.dealType = dealType
      }
      if (availableNow) {
        searchParams.availableNow = true
      }
      if (governorateId !== undefined) {
        searchParams.governorateId = governorateId
        if (wilayaId !== undefined) {
          searchParams.wilayaId = wilayaId
        }
      }

      const res = await searchApi.search(searchParams)
      const raw = res.data

      if (isSectionsView) {
        const allSections = parseSearchSectionsEnvelope(raw)
        const nonEmptySections = allSections.filter((sec) => sec.data.length > 0)
        const total = allSections.reduce((sum, sec) => sum + sec.total, 0)
        return {
          items: [] as UnifiedCardItem[],
          sections: nonEmptySections,
          page: 1,
          total,
          totalPages: 1,
        }
      }

      const parsed = parseListEnvelope<any>(normalizeSearchEnvelope(raw))
      const items = searchCards(parsed.items)
      const rawRecord =
        raw !== null && typeof raw === 'object' && !Array.isArray(raw)
          ? (raw as Record<string, unknown>)
          : undefined

      const total =
        typeof parsed.meta?.total === 'number'
          ? parsed.meta.total
          : typeof rawRecord?.total === 'number'
          ? rawRecord.total
          : parsed.items.length

      const totalPages =
        typeof parsed.meta?.totalPages === 'number'
          ? parsed.meta.totalPages
          : typeof rawRecord?.totalPages === 'number'
          ? rawRecord.totalPages
          : Math.ceil(total / 20) || 1

      return {
        items,
        sections: undefined as SearchSection[] | undefined,
        page: pageParam,
        total,
        totalPages,
      }
    },
    getNextPageParam: (lastPage) => {
      if (isSectionsView) return undefined
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1
      }
      return undefined
    },
    initialPageParam: 1,
    enabled: hasActiveCriteria,
    staleTime: 30 * 1000,
  })

  // Flattened results list for single-vertical tabs, de-duplicated across pages
  const results = useMemo(() => {
    if (isSectionsView || !data?.pages) return []
    return itemsOfPages(data.pages, (page) => page.items)
  }, [isSectionsView, data])

  const sections = useMemo(() => {
    if (!isSectionsView) return []
    return data?.pages?.[0]?.sections ?? []
  }, [isSectionsView, data])

  const totalResultsCount = useMemo(() => {
    if (!data?.pages?.[0]) return 0
    if (isSectionsView) return data.pages[0].total
    return data.pages[0].total || results.length
  }, [data, isSectionsView, results.length])

  // Handle Search Submission (Save to History)
  const submitSearch = useCallback((termToSubmit?: string) => {
    const finalTerm = (termToSubmit ?? query).trim()
    if (finalTerm) {
      addSearch(finalTerm)
      setQuery(finalTerm)
      const event = searchEvent(category, finalTerm)
      if (event) trackFeedEvent(event)
    }
  }, [query, addSearch, category])

  // Clear Handlers
  const clearQuery = useCallback(() => {
    setQuery('')
    if (params.q) {
      const newParams = { ...params }
      delete newParams.q
      router.replace({
        pathname: '/(tabs)/search',
        params: newParams,
      })
    }
  }, [params])

  const clearAllFilters = useCallback(() => {
    setQuery('')
    setCategory(ALL_SEARCH_TAB_ID)
    router.replace({
      pathname: '/(tabs)/search',
      params: {},
    })
  }, [])

  const removeSingleFilter = useCallback((filterKey: Exclude<SearchChipKey, 'category'>) => {
    const newParams = { ...params }
    delete newParams[filterKey]
    if (filterKey === 'governorateId') {
      delete newParams.wilayaId
    }
    router.replace({
      pathname: '/(tabs)/search',
      params: newParams,
    })
  }, [params])

  return {
    query,
    setQuery,
    debouncedQuery,
    category,
    setCategory,
    sortBy,
    setSortBy,
    minPrice,
    maxPrice,
    condition,
    dealType,
    availableNow,
    governorateId,
    wilayaId,
    activeChips,
    activeFiltersCount,
    hasActiveCriteria,
    isSectionsView,
    sections,
    autocompleteSuggestions,
    isFetchingAutocomplete,
    isAutocompleteError,
    autocompleteError,
    refetchAutocomplete,
    isRefetchingAutocomplete,
    results,
    totalResultsCount,
    isLoading: hasActiveCriteria && isLoading,
    isError,
    error,
    isRefetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    searchHistory: history,
    addSearch,
    removeSearch,
    clearHistory,
    submitSearch,
    clearQuery,
    clearAllFilters,
    removeSingleFilter,
  }
}
