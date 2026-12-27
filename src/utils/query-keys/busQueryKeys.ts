import { QueryClient } from '@tanstack/react-query'
import { invalidateSearchCaches } from '../../hooks/searchQueryKeys'

/**
 * Single source of truth for bus listing query keys across the application.
 */
export const busQueryKeys = {
  detail: (id: string, isAuthenticated?: boolean) =>
    isAuthenticated !== undefined
      ? (['bus-detail', id, isAuthenticated ? 'auth' : 'guest'] as const)
      : (['bus-detail', id] as const),
  detailPrefix: (id: string) => ['bus-detail', id] as const,
  similar: (id: string) => ['bus-similar', id] as const,
  busesInfinite: (params?: unknown) => ['buses_infinite', params] as const,
  myBuses: () => ['my-buses'] as const,
  myListings: () => ['my-listings'] as const,
  legacyBus: (id: string) => ['bus', id] as const,
}

export interface InvalidateBusListingOptions {
  removeDetail?: boolean
}

/**
 * Invalidates (or removes) all cached queries related to a bus listing:
 * 1. Detail query for the specific bus ID (invalidated or removed depending on options).
 * 2. Legacy 'bus' detail query for backward compatibility.
 * 3. Prefix invalidation for bus infinite browse queries (['buses_infinite']).
 * 4. Current user's bus listings (['my-buses'] used in useMyBusesInfinite).
 * 5. Current user's combined listings (['my-listings']).
 */
export async function invalidateBusListingQueries(
  queryClient: QueryClient,
  id?: string,
  options?: InvalidateBusListingOptions
): Promise<void> {
  if (id) {
    if (options?.removeDetail) {
      queryClient.removeQueries({ queryKey: ['bus-detail', id] })
      queryClient.removeQueries({ queryKey: ['bus', id] })
    } else {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bus-detail', id] }),
        queryClient.refetchQueries({ queryKey: ['bus-detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['bus', id] }),
      ])
    }
  }

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['buses_infinite'] }),
    queryClient.invalidateQueries({ queryKey: ['my-buses'] }),
    queryClient.invalidateQueries({ queryKey: ['my-listings'] }),
    invalidateSearchCaches(queryClient),
  ])
}
