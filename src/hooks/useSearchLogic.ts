import { useState, useMemo, useCallback, useEffect } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useLocalSearchParams, router } from 'expo-router'
import { searchApi, EntityType, SortBy, SearchParams } from '../api/search'
import { useDebounce } from './useDebounce'
import { useSearchHistory } from './useSearchHistory'
import { parseListEnvelope } from '../utils/parseListEnvelope'
import { searchQueryKeys } from './searchQueryKeys'
import {
  ALL_SEARCH_TAB_ID,
  dedupeSearchHits,
  entityTypeForTab,
  parseSearchTabParam,
  type SearchTabId,
} from '../screens/search/searchTypes'
import { buildSearchActiveChips } from '../screens/search/searchActiveChips'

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

  // Numeric, Condition & Location Filters from URL params or local state
  const minPrice = params.minPrice ? Number(params.minPrice) : undefined
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined
  const condition = params.condition as string | undefined
  const governorateId = params.governorateId ? Number(params.governorateId) : undefined

  // Active filter chips (excluding search text): the badge number is chips.length (D-451 §1)
  const activeChips = useMemo(
    () => buildSearchActiveChips({ category, minPrice, maxPrice, condition, governorateId }),
    [category, minPrice, maxPrice, condition, governorateId]
  )
  const activeFiltersCount = activeChips.length

  // Whether user has entered any search or filter criteria
  const hasActiveCriteria = useMemo(() => {
    return Boolean(
      query.trim() ||
      category !== ALL_SEARCH_TAB_ID ||
      minPrice !== undefined ||
      maxPrice !== undefined ||
      (condition && condition !== 'ALL') ||
      governorateId !== undefined
    )
  }, [query, category, minPrice, maxPrice, condition, governorateId])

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

  // Main Infinite Search Query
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
    queryKey: [...searchQueryKeys.results(), debouncedQuery, resolvedEntityType, minPrice, maxPrice, condition, governorateId, sortBy],
    queryFn: async ({ pageParam = 1 }) => {
      const searchParams: SearchParams = {
        page: pageParam,
        limit: 20,
        sortBy,
      }

      if (debouncedQuery.trim()) {
        searchParams.q = debouncedQuery.trim()
      }
      if (resolvedEntityType) {
        searchParams.entityType = resolvedEntityType
      }
      if (minPrice !== undefined) {
        searchParams.minPrice = minPrice
      }
      if (maxPrice !== undefined) {
        searchParams.maxPrice = maxPrice
      }
      if (condition && condition !== 'ALL') {
        searchParams.condition = condition
      }
      if (governorateId !== undefined) {
        searchParams.governorateId = governorateId
      }

      const res = await searchApi.search(searchParams)
      const raw = res.data
      const parsed = parseListEnvelope<any>(normalizeSearchEnvelope(raw))
      const items = parsed.items
      const rawRecord =
        raw !== null && typeof raw === 'object' && !Array.isArray(raw)
          ? (raw as Record<string, unknown>)
          : undefined

      const total =
        typeof parsed.meta?.total === 'number'
          ? parsed.meta.total
          : typeof rawRecord?.total === 'number'
          ? rawRecord.total
          : items.length

      const totalPages =
        typeof parsed.meta?.totalPages === 'number'
          ? parsed.meta.totalPages
          : typeof rawRecord?.totalPages === 'number'
          ? rawRecord.totalPages
          : Math.ceil(total / 20) || 1

      return {
        items,
        page: pageParam,
        total,
        totalPages,
      }
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.page < lastPage.totalPages) {
        return lastPage.page + 1
      }
      return undefined
    },
    initialPageParam: 1,
    enabled: hasActiveCriteria,
    staleTime: 30 * 1000,
  })

  // Flattened results list, de-duplicated by `${entityType}:${id}` across pages
  const results = useMemo(() => {
    if (!data?.pages) return []
    return dedupeSearchHits(data.pages.flatMap(page => page.items))
  }, [data])

  const totalResultsCount = useMemo(() => {
    if (!data?.pages?.[0]) return 0
    return data.pages[0].total || results.length
  }, [data, results.length])

  // Handle Search Submission (Save to History)
  const submitSearch = useCallback((termToSubmit?: string) => {
    const finalTerm = (termToSubmit ?? query).trim()
    if (finalTerm) {
      addSearch(finalTerm)
      setQuery(finalTerm)
    }
  }, [query, addSearch])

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

  const removeSingleFilter = useCallback((filterKey: 'minPrice' | 'maxPrice' | 'condition' | 'governorateId') => {
    const newParams = { ...params }
    delete newParams[filterKey]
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
    governorateId,
    activeChips,
    activeFiltersCount,
    hasActiveCriteria,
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
