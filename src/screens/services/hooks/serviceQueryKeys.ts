import type { QueryClient } from '@tanstack/react-query'
import { invalidateSearchCaches } from '../../../hooks/searchQueryKeys'

/**
 * Standard query keys for Car Service listing data fetching & cache invalidation.
 */
export const serviceQueryKeys = {
  all: ['services'] as const,
  lists: () => [...serviceQueryKeys.all, 'list'] as const,
  infinite: () => [...serviceQueryKeys.all, 'infinite'] as const,
  my: () => [...serviceQueryKeys.all, 'my'] as const,
  details: () => [...serviceQueryKeys.all, 'detail'] as const,
  detail: (id: string, auth: boolean) =>
    [...serviceQueryKeys.detailPrefix(id), auth ? 'auth' : 'guest'] as const,
  detailPrefix: (id: string) => ['services-detail', id] as const,
}

export interface InvalidateServiceListingQueriesOptions {
  /**
   * If true, also removes the specific detail query from the cache (e.g. after deletion).
   */
  removeDetail?: boolean
}

/**
 * Invalidate all queries related to service listings (infinite lists, my services, general listings)
 * and optionally the detail query for a specific service ID.
 */
export async function invalidateServiceListingQueries(
  queryClient: QueryClient,
  id?: string,
  options?: InvalidateServiceListingQueriesOptions
): Promise<void> {
  const promises: Promise<unknown>[] = [
    queryClient.invalidateQueries({ queryKey: ['services'] }),
    queryClient.invalidateQueries({ queryKey: ['services-infinite'] }),
    queryClient.invalidateQueries({ queryKey: ['my-services'] }),
    queryClient.invalidateQueries({ queryKey: ['my-listings'] }),
    queryClient.invalidateQueries({ queryKey: ['listings'] }),
    invalidateSearchCaches(queryClient),
  ]

  if (id) {
    const detailKeys = [['service', id], serviceQueryKeys.detailPrefix(id)] as const
    if (options?.removeDetail) {
      for (const queryKey of detailKeys) {
        queryClient.removeQueries({ queryKey })
      }
    } else {
      for (const queryKey of detailKeys) {
        promises.push(queryClient.invalidateQueries({ queryKey }))
      }
    }
  }

  await Promise.all(promises)
}
