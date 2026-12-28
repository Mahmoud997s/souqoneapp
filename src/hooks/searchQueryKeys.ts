import type { QueryClient } from '@tanstack/react-query'

/**
 * Single source of truth for the search's query keys.
 * Every key starts with 'search-results' or 'search-autocomplete', so a prefix
 * invalidation of those two roots drops every cached search page and suggestion.
 */
export const searchQueryKeys = {
  results: () => ['search-results'] as const,
  sections: () => ['search-results', 'sections'] as const,
  autocomplete: () => ['search-autocomplete'] as const,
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
