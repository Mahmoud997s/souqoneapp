import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { onlineManager, useInfiniteQuery, useQuery, type InfiniteData } from '@tanstack/react-query'
import { shouldRetryQuery } from '../../../api/queryClient'
import { useAuthStore } from '../../../store/authStore'
import {
  homeFeedApi,
  homeFeedErrorKind,
  isFeedNetworkError,
  isFeedRateLimited,
  isFeedSessionLost,
  isHomeFeedDisabled,
  type HomeFeedErrorKind,
} from '../api/homeFeed'
import type { HomeFeedItem, HomeFeedLocationParams, HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
import { buildHomeRows, reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'
import { ownNewListingItem, useOwnNewListingStore } from '../store/ownNewListingStore'
import { readHomeFeedSnapshot, saveHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { homeFeedKeys, homeLocationKey, homeViewerKey } from './homeFeedKeys'

/** A feed session lives 30 idle minutes on the server; the pages here live as long. */
export const HOME_FEED_GC_TIME_MS = 30 * 60 * 1000

/** P9: at most 10 pages (about 200 listings) in memory: page one and the 9 around the reader. */
export const HOME_FEED_MAX_PAGES = 10

/** How many times in a row a lost session may restart the tab before it shows an error. */
const MAX_SILENT_RESTARTS = 2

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
const NO_ITEMS: HomeFeedItem[] = []

export function homeFeedRetry(failureCount: number, error: unknown): boolean {
  if (isFeedSessionLost(error) || isHomeFeedDisabled(error) || isFeedRateLimited(error)) return false
  // Offline: retrying now only fails again. The list retries when the net returns.
  if (isFeedNetworkError(error) && !onlineManager.isOnline()) return false
  return shouldRetryQuery(failureCount, error)
}

export function nextMoreParam(last: HomeFeedPage, lastParam: HomeFeedMoreParam): HomeFeedMoreParam | undefined {
  return last.hasMore && last.nextCursor
    ? { cursor: last.nextCursor, prev: lastParam, start: lastParam.start + (last.items?.length ?? 0) }
    : undefined
}

export function previousMoreParam(firstParam: HomeFeedMoreParam): HomeFeedMoreParam | undefined {
  return firstParam.prev ?? undefined
}

export interface UseHomeFeedOptions {
  section: HomeFeedSection
  location?: HomeFeedLocationParams
  /**
   * Pass the server flag (useHomeFeedConfig().enabled). Off by default, so the
   * old home never makes a feed call or sends a device id or a place.
   */
  enabled?: boolean
  /** Listings removed while scrolling; they drop out of the rows at once. */
  removedKeys?: ReadonlySet<string>
}

/**
 * One tab of the smart home (plan 6.1): page one, then the later pages read
 * with the server's cursor.
 *
 * - Page one is its own entry (the session's start, with the strips and the
 *   place). It can't be read again without opening a new session, so it is
 *   always kept. The later pages are one infinite list per session.
 * - P9: at most HOME_FEED_MAX_PAGES pages in memory. Older later pages are let
 *   go at the top, a gap row stands in their place, and they come back with
 *   their own cursors when the reader scrolls up to it.
 * - P11: page one is kept on the phone; the next open draws that copy at once
 *   while the fresh page loads, with no load more and no impressions.
 * - Each tab and place has its own cache entry, so switching tabs keeps each
 *   tab's pages and scroll (plan 6.3). Nothing refetches by itself.
 * - `loadMore` never asks twice at once and stops after a failed page until
 *   `retryMore` (the inline retry).
 * - `refresh` (pull to refresh, home tap on home) keeps what is on screen
 *   while a new session loads, so the list doesn't blank.
 * - A lost session (410, or a cursor the server no longer reads) restarts the
 *   tab silently from page one, as the contract says.
 */
export function useHomeFeed({ section, location, enabled = false, removedKeys }: UseHomeFeedOptions) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  // G3: the user's own new listing, on top of their home for this session.
  const ownListing = useOwnNewListingStore((s) => s.listing)
  const own = useMemo(() => ownNewListingItem(ownListing, userId, section), [ownListing, userId, section])
  const viewer = homeViewerKey(userId)
  const placeKey = homeLocationKey(location)

  const head = useQuery({
    queryKey: homeFeedKeys.feed(viewer, section, placeKey),
    queryFn: ({ signal }) => homeFeedApi.getFeed({ section, cursor: null, location, signal }),
    enabled,
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: homeFeedRetry,
  })
  const headPage = head.data

  // P11: the copy from the last open, read once per viewer and tab.
  const snapshot = useQuery({
    queryKey: homeFeedKeys.feedSnapshot(viewer, section),
    queryFn: () => readHomeFeedSnapshot(viewer, section),
    enabled,
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: false,
  })
  useEffect(() => {
    if (enabled && headPage) saveHomeFeedSnapshot(viewer, section, headPage)
  }, [enabled, headPage, viewer, section])

  const firstMore: HomeFeedMoreParam | null =
    headPage?.hasMore && headPage.nextCursor ? { cursor: headPage.nextCursor, prev: null, start: headPage.items.length } : null
  const sessionStamp = headPage ? (headPage.sessionId ?? `g:${headPage.generatedAt}`) : ''

  const more = useInfiniteQuery<HomeFeedPage, Error, MoreData, readonly unknown[], HomeFeedMoreParam>({
    queryKey: homeFeedKeys.feedMore(viewer, section, placeKey, sessionStamp),
    queryFn: ({ pageParam, signal }) => homeFeedApi.getFeed({ section, cursor: pageParam.cursor, location, signal }),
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
  const moreData: MoreData | undefined = more.data
  const morePages = moreData?.pages.length ?? 0

  const error = head.error ?? more.error
  const { refetch: refetchHead } = head
  const {
    isFetchNextPageError,
    isFetchPreviousPageError,
    isFetchingNextPage,
    isFetchingPreviousPage,
    hasNextPage,
    hasPreviousPage,
    fetchNextPage,
    fetchPreviousPage,
  } = more

  const restartFirstPage = useCallback(async () => {
    await refetchHead()
  }, [refetchHead])

  // Silent restart on a lost session, at most MAX_SILENT_RESTARTS times in a row.
  const restarts = useRef(0)
  const [restartCount, setRestartCount] = useState(0)
  useEffect(() => {
    if (!error || !isFeedSessionLost(error)) return
    if (restarts.current >= MAX_SILENT_RESTARTS) return
    restarts.current += 1
    setRestartCount((n) => n + 1)
    void restartFirstPage()
  }, [error, restartFirstPage])
  useEffect(() => {
    if (head.isSuccess && !more.isError) restarts.current = 0
  }, [head.isSuccess, more.isError, headPage, moreData])

  const canMore = morePages > 0 ? hasNextPage : firstMore !== null
  const loadMore = useCallback(() => {
    if (!canMore || isFetchingNextPage || isFetchNextPageError) return
    void fetchNextPage({ cancelRefetch: false })
  }, [canMore, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  const retryMore = useCallback(() => {
    if (!canMore || isFetchingNextPage) return
    void fetchNextPage({ cancelRefetch: false })
  }, [canMore, isFetchingNextPage, fetchNextPage])

  const loadPrevious = useCallback(() => {
    if (!hasPreviousPage || isFetchingPreviousPage) return
    void fetchPreviousPage({ cancelRefetch: false })
  }, [hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage])

  const [isRefreshing, setRefreshing] = useState(false)
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await restartFirstPage()
    } finally {
      setRefreshing(false)
    }
  }, [restartFirstPage])

  // P11: the phone's copy stands in until the real page one (or for an offline first open).
  const stored = !headPage && enabled ? (snapshot.data ?? null) : null
  const shownHead = headPage ?? stored?.page
  const headItems = shownHead?.items ?? NO_ITEMS
  const hasPrevious = Boolean(headPage && hasPreviousPage)

  const items = useMemo(
    () => (moreData && headPage ? headItems.concat(...moreData.pages.map((p) => p.items ?? NO_ITEMS)) : headItems),
    [headItems, moreData, headPage],
  )
  const lastPage = headPage && moreData && morePages > 0 ? moreData.pages[morePages - 1] : headPage
  const hasMore = Boolean(lastPage?.hasMore && lastPage?.nextCursor)
  // Items between page one and the first page still in memory (let go at the top, P9).
  const droppedItems = hasPrevious && moreData ? Math.max(0, moreData.pageParams[0].start - headItems.length) : 0

  // Rows that did not change keep their object, so a new page draws only its new rows.
  const lastRows = useRef<HomeRow[]>([])
  const rows: HomeRow[] = useMemo(() => {
    const built = buildHomeRows(items, {
      hasMore: stored ? false : hasMore,
      removedKeys,
      groupOperators: section === 'all',
      gapAt: hasPrevious ? headItems.length : null,
      // G3: on top of a feed that shows, never alone over the skeleton or the error.
      own: shownHead ? own : null,
    })
    // The copy is a picture of page one: its last small card shows alone, but the feed is not over.
    const next = reuseHomeRows(lastRows.current, stored ? built.filter((r) => r.type !== 'end') : built)
    lastRows.current = next
    return next
  }, [items, hasMore, removedKeys, section, hasPrevious, headItems.length, stored, own, shownHead])

  const hasData = Boolean(headPage)
  // A lost session that is (or is about to be) restarted shows no error.
  const sessionLostPending = Boolean(
    error && isFeedSessionLost(error) && (head.isFetching || restarts.current < MAX_SILENT_RESTARTS),
  )
  const errorKind: HomeFeedErrorKind | null = error ? homeFeedErrorKind(error) : null
  // While the snapshot is the head, wait for it to be read before the skeleton or error decides.
  const snapshotReading = enabled && !headPage && snapshot.isPending

  return {
    rows,
    /** generatedAt of page one: the "since" for new listings (none for the phone's copy). */
    since: headPage?.generatedAt ?? null,
    /** None for the phone's copy, so no impression is counted for it. */
    sessionId: headPage?.sessionId ?? null,
    personalized: shownHead?.personalized ?? false,
    location: shownHead?.location ?? null,
    hasMore: hasData && hasMore,
    /** P11: what shows is the copy from the last open; the fresh page is loading or failed. */
    isSnapshot: stored !== null,
    /** P9: listings let go at the top, before the first page still in memory. */
    droppedItems,

    /** First open with nothing to show yet: the skeleton. */
    isInitialLoading: enabled && !hasData && !stored && (head.isPending || snapshotReading) && !head.isError,
    /** First open failed: full-screen error with a retry (the phone's copy shows instead when there is one). */
    isInitialError: !hasData && !stored && head.isError && !sessionLostPending,
    /** The server turned the new home off: show the old home. */
    isDisabled: Boolean(error && isHomeFeedDisabled(error)),
    /** Loaded, and the server has nothing for this tab. */
    isEmpty: hasData && rows.length === 0 && !hasMore,
    isRefreshing,
    isFetchingMore: isFetchingNextPage,
    /** A later page failed: inline error row with a retry. */
    isMoreError: hasData && isFetchNextPageError && !sessionLostPending,
    /** P9: pages let go at the top are there to read again. */
    hasPrevious,
    isFetchingPrevious: isFetchingPreviousPage,
    isPreviousError: hasData && isFetchPreviousPageError && !sessionLostPending,
    errorKind: sessionLostPending ? null : errorKind,
    restartCount,

    loadMore,
    retryMore,
    loadPrevious,
    refresh,
    /** Retry after a first-load error, or for the phone's copy. */
    retry: () => void refetchHead(),
  }
}
