import type { QueryClient } from '@tanstack/react-query'
import type { ServicesQuery } from '../../types/contracts/servicesQuery'
import { invalidateSearchCaches } from '../../hooks/searchQueryKeys'

/** Where the services are kept: a service's own page, and the browse page's list. */
export const serviceQueryKeys = {
  servicesInfinite: (query: ServicesQuery) => ['services-infinite', query] as const,
  detail: (id: string) => ['service', id] as const,
  similar: (id: string) => ['service-similar', id] as const,
}

export interface InvalidateServiceListingQueriesOptions {
  /**
   * If true, also removes the specific detail query from the cache (e.g. after deletion).
   */
  removeDetail?: boolean
}

/**
 * Invalidate all queries related to service listings (infinite lists, my services, my listings)
 * and optionally the detail query for a specific service ID.
 */
export async function invalidateServiceListingQueries(
  queryClient: QueryClient,
  id?: string,
  options?: InvalidateServiceListingQueriesOptions
): Promise<void> {
  const promises: Promise<unknown>[] = [
    queryClient.invalidateQueries({ queryKey: ['services-infinite'] }),
    queryClient.invalidateQueries({ queryKey: ['my-services'] }),
    queryClient.invalidateQueries({ queryKey: ['my-listings'] }),
    invalidateSearchCaches(queryClient),
  ]

  if (id) {
    const queryKey = serviceQueryKeys.detail(id)
    if (options?.removeDetail) queryClient.removeQueries({ queryKey })
    else promises.push(queryClient.invalidateQueries({ queryKey }))
  }

  await Promise.all(promises)
}
