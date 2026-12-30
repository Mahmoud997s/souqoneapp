import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { busesApi } from '../../../api/buses'
import { equipmentApi } from '../../../api/equipment'
import { listingsApi } from '../../../api/listings'
import { partsApi } from '../../../api/parts'
import { servicesApi } from '../../../api/services'
import { useMyOperators } from '../../../hooks/useEquipment'
import type { MyListingItem, MyListingsParams, MySection } from '../../../types/my-listings.types'
import { extractArray, normalizeAndMerge } from '../../../utils/normalizeAndMerge'
import { itemsOfPages } from '../../../utils/pagedItems'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'

const PAGE_SIZE = 20

/** The operators are not paged: an account has one card. */
type PagedSection = Exclude<MySection, 'operators'>

/** Where each section keeps the owner's own listings, and the start of its cache key. */
const SOURCES: Record<PagedSection, { key: string; read: (params: MyListingsParams) => Promise<{ data: unknown }> }> = {
  cars: { key: 'my-cars', read: (params) => listingsApi.getMy(params) },
  buses: { key: 'my-buses', read: (params) => busesApi.getMy(params) },
  equipment: { key: 'my-equipment', read: (params) => equipmentApi.getMy(params) },
  parts: { key: 'my-parts', read: (params) => partsApi.getMy(params) },
  services: { key: 'my-services', read: (params) => servicesApi.getMy(params) },
}

/** Every cache my listings reads, by the start of its key: the numbers and each section's list. */
export const MY_LISTINGS_CACHE_KEYS: readonly unknown[] = [
  'my-listings',
  'my-operators',
  ...Object.values(SOURCES).map((source) => source.key),
]

export interface SectionFilter {
  status?: MyListingsParams['status']
  dealType?: MyListingsParams['dealType']
}

/** One section's list as the page reads it. */
export interface SectionListings {
  items: MyListingItem[]
  /** Asked for, and not answered yet. */
  isLoading: boolean
  isError: boolean
  error: unknown
  hasNextPage: boolean
  isLoadingMore: boolean
  isMoreFailed: boolean
  loadMore: () => void
}

/** A paged section, asked for only while `isWanted`. */
export function usePagedListings(section: PagedSection, filter: SectionFilter, isWanted: boolean): SectionListings {
  const { key, read } = SOURCES[section]
  const query = useInfiniteQuery({
    queryKey: [key, filter],
    queryFn: async ({ pageParam }) => {
      const { data } = await read({ ...filter, page: pageParam, limit: PAGE_SIZE })
      return parseListEnvelope<unknown>(data)
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => (lastPage.hasNextPage ? pages.length + 1 : undefined),
    enabled: isWanted,
  })
  const { data, fetchNextPage } = query
  const items = useMemo(
    () => (isWanted ? normalizeAndMerge({ [section]: itemsOfPages(data?.pages, extractArray) }) : []),
    [section, data, isWanted],
  )

  return {
    items,
    isLoading: isWanted && query.isPending,
    isError: isWanted && query.isError,
    error: query.error,
    hasNextPage: isWanted && query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    isMoreFailed: isWanted && query.isFetchNextPageError,
    loadMore: fetchNextPage,
  }
}

const noMore = () => {}

/** The owner's operator cards. The server sends them all, so the status is matched here. */
export function useOperatorListings({ status }: SectionFilter, isWanted: boolean): SectionListings {
  const query = useMyOperators(isWanted)
  const { data } = query
  const items = useMemo(() => {
    if (!isWanted) return []
    const all = normalizeAndMerge({ operators: data })
    return status ? all.filter((item) => item.rawStatus === status) : all
  }, [data, status, isWanted])

  return {
    items,
    isLoading: isWanted && query.isPending,
    isError: isWanted && query.isError,
    error: query.error,
    hasNextPage: false,
    isLoadingMore: false,
    isMoreFailed: false,
    loadMore: noMore,
  }
}
