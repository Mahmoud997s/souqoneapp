import { useState, useMemo, useCallback } from 'react'
import { useListingNavigation } from '../navigation/useListingNavigation'
import { useAllMyListings } from './useAllMyListings'
import { useMyListingOwnerActions } from './useMyListingOwnerActions'
import { MyListingItem, type MyListingCardHandlers } from '../types/my-listings.types'
import { MY_LISTINGS_SECTIONS_CONFIG, type GroupedSectionData } from '../constants/myListingsSections'
import { matchesMyListingsFilter } from '../utils/matchesMyListingsFilter'

export function useMyListingsScreen() {
  const { openListing } = useListingNavigation()
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [activeSubFilter, setActiveSubFilter] = useState<string>('all')
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)

  const {
    items,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useAllMyListings(activeCategory)

  const filteredData = useMemo(() => {
    const section = MY_LISTINGS_SECTIONS_CONFIG.find((config) => config.categoryId === activeCategory)?.entityType
    return items.filter(
      (item) =>
        (activeCategory === 'all' || item.entityType === section) && matchesMyListingsFilter(item, activeSubFilter),
    )
  }, [items, activeCategory, activeSubFilter])

  const handleSelectCategory = useCallback((categoryId: string) => {
    setActiveCategory(categoryId)
    setActiveSubFilter('all') // reset sub-filter on category tab switch
  }, [])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } finally {
      setIsRefreshing(false)
    }
  }, [refetch])

  const { edit, openMenu, isBusy } = useMyListingOwnerActions(refetch)

  const open = useCallback((item: MyListingItem) => openListing(item.entityType, item.id), [openListing])

  const categoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {
      all: items.length,
      cars: 0,
      buses: 0,
      equipment: 0,
      parts: 0,
      services: 0,
      operators: 0,
    }
    for (const item of items) {
      const category = MY_LISTINGS_SECTIONS_CONFIG.find((config) => config.entityType === item.entityType)?.categoryId
      if (category) counts[category] += 1
    }
    return counts
  }, [items])

  const groupedSections = useMemo<GroupedSectionData[]>(() => {
    if (activeCategory !== 'all') return []
    return MY_LISTINGS_SECTIONS_CONFIG.map((config) => ({
      config,
      items: filteredData.filter((item) => item.entityType === config.entityType),
    })).filter((section) => section.items.length > 0)
  }, [activeCategory, filteredData])

  const cards = useMemo<MyListingCardHandlers>(
    () => ({ onOpen: open, onEdit: edit, onMenu: openMenu, isBusy }),
    [open, edit, openMenu, isBusy],
  )

  return {
    activeCategory,
    activeSubFilter,
    handleSelectCategory,
    setActiveSubFilter,
    filteredData,
    categoryCounts,
    groupedSections,
    isLoading,
    isError,
    error,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    handleRefresh,
    isRefreshing,
    cards,
  }
}
