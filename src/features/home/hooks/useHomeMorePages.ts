import { useCallback } from 'react'
import { useInfiniteQuery, type InfiniteData } from '@tanstack/react-query'
import { homeFeedApi } from '../api/homeFeed'
import type { HomeFeedCardItem, HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
import { homeFeedKeys, homeLocationKey } from './homeFeedKeys'
import { HOME_FEED_GC_TIME_MS, homeFeedRetry, type HomePlace } from './homeFirstPage'

/** P9: at most 10 pages (about 200 listings) in memory: page one and the 9 around the reader. */
export const HOME_FEED_MAX_PAGES = 10

/**
 * Where a later page starts. `prev` is the page before it, so a page let go
 * at the top (P9) can be read again with its own cursor while the session
 * lives; `start` counts the items before it, for impression positions.
 */
export interface HomeFeedMoreParam {
  cursor: string
  prev: HomeFeedMoreParam | null
  start: number
}

type MoreData = InfiniteData<HomeFeedPage, HomeFeedMoreParam>

const NO_MORE_PARAM: HomeFeedMoreParam = { cursor: '', prev: null, start: 0 }
const NO_ITEMS: HomeFeedCardItem[] = []

export function nextMoreParam(last: HomeFeedPage, lastParam: HomeFeedMoreParam): HomeFeedMoreParam | undefined {
  return last.hasMore && last.nextCursor
    ? { cursor: last.nextCursor, prev: lastParam, start: lastParam.start + last.items.length }
    : undefined
}

export function previousMoreParam(firstParam: HomeFeedMoreParam): HomeFeedMoreParam | undefined {
  return firstParam.prev ?? undefined
}

function firstMoreParam(page: HomeFeedPage | undefined): HomeFeedMoreParam | null {
  return page?.hasMore && page.nextCursor ? { cursor: page.nextCursor, prev: null, start: page.items.length } : null
}

/**
 * The pages after page one, read with the server's cursor: one infinite list per session.
 *
 * - P9: at most HOME_FEED_MAX_PAGES pages in memory. Older ones are let go at the
 *   top and come back with their own cursors when the reader scrolls up to the gap.
 * - `loadMore` never asks twice at once, and after a failed page it waits for
 *   `retryMore` (the inline retry).
 */
export function useHomeMorePages(viewer: string, section: HomeFeedSection, place: HomePlace, page: HomeFeedPage | undefined) {
  const firstMore = firstMoreParam(page)
  const session = page ? (page.sessionId ?? `g:${page.generatedAt}`) : ''
  const more = useInfiniteQuery<HomeFeedPage, Error, MoreData, readonly unknown[], HomeFeedMoreParam>({
    queryKey: homeFeedKeys.feedMore(viewer, section, homeLocationKey(place.params), session),
    queryFn: ({ pageParam, signal }) => homeFeedApi.getFeed({ section, cursor: pageParam.cursor, location: place.params, signal }),
    initialPageParam: firstMore ?? NO_MORE_PARAM,
    getNextPageParam: (last, _all, lastParam) => nextMoreParam(last, lastParam),
    getPreviousPageParam: (_first, _all, firstParam) => previousMoreParam(firstParam),
    maxPages: HOME_FEED_MAX_PAGES - 1,
    // Read only when asked (load more), never by itself.
    enabled: false,
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: homeFeedRetry,
  })
  const {
    data,
    isFetchNextPageError,
    isFetchingNextPage,
    isFetchingPreviousPage,
    hasPreviousPage,
    fetchNextPage,
    fetchPreviousPage,
  } = more
  const canMore = data ? more.hasNextPage : firstMore !== null

  const retryMore = useCallback(() => {
    if (canMore && !isFetchingNextPage) void fetchNextPage({ cancelRefetch: false })
  }, [canMore, isFetchingNextPage, fetchNextPage])

  const loadMore = useCallback(() => {
    if (!isFetchNextPageError) retryMore()
  }, [isFetchNextPageError, retryMore])

  const loadPrevious = useCallback(() => {
    if (hasPreviousPage && !isFetchingPreviousPage) void fetchPreviousPage({ cancelRefetch: false })
  }, [hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage])

  const firstStart = data?.pageParams[0]?.start ?? 0
  return {
    /** The later pages in memory; the same array until one comes or goes. */
    pages: data?.pages,
    hasMore: canMore,
    hasPrevious: hasPreviousPage,
    /** Listings let go between page one and the first later page in memory. */
    droppedItems: hasPreviousPage ? firstStart - (page?.items ?? NO_ITEMS).length : 0,
    error: more.error,
    isMoreError: isFetchNextPageError,
    isPreviousError: more.isFetchPreviousPageError,
    isFetchingMore: isFetchingNextPage,
    isFetchingPrevious: isFetchingPreviousPage,
    loadMore,
    retryMore,
    loadPrevious,
  }
}
