import type { QueryClient } from '@tanstack/react-query'
import type { SearchParams } from '../api/search'

/**
 * Single source of truth for the search screen query keys (D-451 §7).
 * Every key starts with 'search-results' or 'search-autocomplete', so a prefix
 * invalidation of those two roots drops every cached search page and count.
 */
export const searchQueryKeys = {
  results: () => ['search-results'] as const,
  sections: () => ['search-results', 'sections'] as const,
  autocomplete: () => ['search-autocomplete'] as const,
  /** limit=1 count probe used by the filters sheet apply label. */
  resultsCount: (params: SearchParams) => ['search-results', 'count', params] as const,
}

/**
 * Drops (invalidates) every cached search result and suggestion list.
 * Called by each per-vertical listing invalidator and by the shared detail not-found state.
 */
export async function invalidateSearchCaches(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: searchQueryKeys.results() }),
    queryClient.invalidateQueries({ queryKey: searchQueryKeys.autocomplete() }),
  ])
}
