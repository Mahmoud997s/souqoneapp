import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMyListingOwnerActions } from '../../../hooks/useMyListingOwnerActions'
import { usePullToRefresh } from '../../../hooks/usePullToRefresh'
import { useListingNavigation } from '../../../navigation/useListingNavigation'
import type { MyListingCardHandlers, MyListingItem, MySection } from '../../../types/my-listings.types'
import { listingCountsQuery } from '../listingCountsQuery'
import { MY_SECTION_KEYS, type CategoryKey, type DealKey, type StatusKey } from '../model/sections'
import { MY_LISTINGS_CACHE_KEYS, useOperatorListings, usePagedListings } from './useSectionListings'

/** One section of "الكل": its first listings, and how many it has in all. */
export interface SectionGroup {
  section: MySection
  count: number
  items: MyListingItem[]
}

/** Which section and filters are chosen, and only the lists they need. */
export function useMyListingsPage() {
  const [category, setCategory] = useState<CategoryKey>('all')
  const [status, setStatus] = useState<StatusKey>('all')
  const [deal, setDeal] = useState<DealKey>('all')
  const counts = useQuery(listingCountsQuery)

  const countOf = useCallback(
    (section: MySection): number | undefined => {
      const held = counts.data?.sections[section]
      if (!held) return undefined
      return status === 'all' ? held.total : held.statuses[status]
    },
    [counts.data, status],
  )
  // A section with nothing in it is not asked for. Without the numbers, every chosen section is.
  const isWanted = (section: MySection) =>
    !counts.isPending && (category === 'all' || category === section) && countOf(section) !== 0
  const filterOf = (section: MySection) => ({
    status: status === 'all' ? undefined : status,
    dealType: category === section && deal !== 'all' ? deal : undefined,
  })

  const lists = {
    cars: usePagedListings('cars', filterOf('cars'), isWanted('cars')),
    buses: usePagedListings('buses', filterOf('buses'), isWanted('buses')),
    equipment: usePagedListings('equipment', filterOf('equipment'), isWanted('equipment')),
    parts: usePagedListings('parts', filterOf('parts'), isWanted('parts')),
    services: usePagedListings('services', filterOf('services'), isWanted('services')),
    operators: useOperatorListings(filterOf('operators'), isWanted('operators')),
  }

  const asked = MY_SECTION_KEYS.map((section) => lists[section])
  const failed = asked.find((list) => list.isError && !list.isMoreFailed)
  const open = category === 'all' ? null : lists[category]

  // Each section keeps its items until its own rows change, so a card draws again only for its own row.
  const groups: SectionGroup[] = MY_SECTION_KEYS.filter((section) => lists[section].items.length > 0).map(
    (section) => ({ section, count: countOf(section) ?? lists[section].items.length, items: lists[section].items }),
  )

  const queryClient = useQueryClient()
  const refresh = useCallback(
    () =>
      queryClient.refetchQueries({
        type: 'active',
        predicate: (query) => MY_LISTINGS_CACHE_KEYS.includes(query.queryKey[0]),
      }),
    [queryClient],
  )
  const { refreshing, onRefresh } = usePullToRefresh(refresh)

  const { edit, openMenu, isBusy } = useMyListingOwnerActions(refresh)
  const { openListing } = useListingNavigation()
  const openItem = useCallback((item: MyListingItem) => openListing(item.entityType, item.id), [openListing])
  const cards = useMemo<MyListingCardHandlers>(
    () => ({ onOpen: openItem, onEdit: edit, onMenu: openMenu, isBusy }),
    [openItem, edit, openMenu, isBusy],
  )

  const selectCategory = useCallback((next: CategoryKey) => {
    setCategory(next)
    setDeal('all')
  }, [])

  return {
    category,
    status,
    deal,
    selectCategory,
    selectStatus: setStatus,
    selectDeal: setDeal,
    counts: counts.data,
    items: open?.items ?? [],
    groups: category === 'all' ? groups : [],
    isLoading: counts.isPending || asked.some((list) => list.isLoading),
    isError: Boolean(failed),
    error: failed?.error,
    hasNextPage: open?.hasNextPage ?? false,
    isLoadingMore: open?.isLoadingMore ?? false,
    isMoreFailed: open?.isMoreFailed ?? false,
    loadMore: open?.loadMore,
    refresh,
    refreshing,
    onRefresh,
    cards,
  }
}
