import React from 'react'
import { RefreshControl } from 'react-native'
import { Colors } from '../constants/colors'
import { usePullToRefresh, type RefetchFn } from './usePullToRefresh'

interface PagedQuery {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  fetchNextPage: () => unknown
}

/**
 * How a list read page by page scrolls: the next page near its end, and a pull from its top to read it
 * again. A page that failed is not asked for again by scrolling; the list's foot offers that.
 */
export function usePagedListScroll(query: PagedQuery, onPull: RefetchFn) {
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query
  const { refreshing, onRefresh } = usePullToRefresh(onPull)
  return {
    onEndReached: () => {
      if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage()
    },
    onEndReachedThreshold: 0.5,
    refreshControl: (
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} colors={[Colors.primary]} />
    ),
  }
}
