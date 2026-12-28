import { QueryClient } from '@tanstack/react-query'
import { invalidateSearchCaches } from '../../hooks/searchQueryKeys'

/**
 * Single source of truth for spare parts query keys across the application.
 */
export const partQueryKeys = {
  detail: (id: string, isAuthenticated?: boolean) =>
    isAuthenticated !== undefined
      ? (['parts-detail', id, isAuthenticated ? 'auth' : 'guest'] as const)
      : (['parts-detail', id] as const),
  detailPrefix: (id: string) => ['parts-detail', id] as const,
  similar: (id: string) => ['part-similar', id] as const,
  partsInfinite: (params?: unknown) => ['parts-infinite', params] as const,
  partItem: (id: string) => ['parts-item', id] as const,
  myParts: () => ['my-parts'] as const,
  myListings: () => ['my-listings'] as const,
}

export interface InvalidatePartListingOptions {
  removeDetail?: boolean
}

/**
 * Invalidates (or removes) all cached queries related to a spare part listing.
 */
export async function invalidatePartListingQueries(
  queryClient: QueryClient,
  id?: string,
  options?: InvalidatePartListingOptions
): Promise<void> {
  if (id) {
    if (options?.removeDetail) {
      queryClient.removeQueries({ queryKey: partQueryKeys.detailPrefix(id) })
      queryClient.removeQueries({ queryKey: partQueryKeys.partItem(id) })
    } else {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: partQueryKeys.detailPrefix(id) }),
        queryClient.refetchQueries({ queryKey: partQueryKeys.detailPrefix(id) }),
        queryClient.invalidateQueries({ queryKey: partQueryKeys.partItem(id) }),
      ])
    }
  }

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['parts-infinite'] }),
    queryClient.invalidateQueries({ queryKey: partQueryKeys.myParts() }),
    queryClient.invalidateQueries({ queryKey: partQueryKeys.myListings() }),
    invalidateSearchCaches(queryClient),
  ])
}
