import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { onlineManager, useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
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
import type { HomeFeedLocationParams, HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
import { buildHomeRows, reuseHomeRows, type HomeRow } from '../utils/buildHomeRows'
import { homeFeedKeys, homeLocationKey, homeViewerKey } from './homeFeedKeys'

/** A feed session lives 30 idle minutes on the server; the pages here live as long. */
export const HOME_FEED_GC_TIME_MS = 30 * 60 * 1000

/** How many times in a row a lost session may restart the tab before it shows an error. */
const MAX_SILENT_RESTARTS = 2

type FeedData = InfiniteData<HomeFeedPage, string | null>

export function homeFeedRetry(failureCount: number, error: unknown): boolean {
  if (isFeedSessionLost(error) || isHomeFeedDisabled(error) || isFeedRateLimited(error)) return false
  // Offline: retrying now only fails again. The list retries when the net returns.
  if (isFeedNetworkError(error) && !onlineManager.isOnline()) return false
  return shouldRetryQuery(failureCount, error)
}

/** Keeps only the first page, so the next fetch starts one fresh session (pull to refresh, lost session). */
function keepFirstPage(data: FeedData | undefined): FeedData | undefined {
  if (!data || data.pages.length <= 1) return data
  return { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) }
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
 * One tab of the smart home (plan 6.1): an infinite list read page by page
 * with the server's cursor.
 *
 * - Each tab and place has its own cache entry, so switching tabs keeps each
 *   tab's pages and scroll (plan 6.3). Nothing refetches by itself.
 * - `loadMore` never asks twice at once and stops after a failed page until
 *   `retryMore` (the inline retry).
 * - `refresh` (pull to refresh, home tap on home) keeps page one on screen
 *   while a new session loads, so the list doesn't blank.
 * - A lost session (410, or a cursor the server no longer reads) restarts the
 *   tab silently from page one, as the contract says.
 */
export function useHomeFeed({ section, location, enabled = false, removedKeys }: UseHomeFeedOptions) {
  const queryClient = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const queryKey = homeFeedKeys.feed(homeViewerKey(userId), section, homeLocationKey(location))

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) => homeFeedApi.getFeed({ section, cursor: pageParam, location, signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (last: HomeFeedPage) => (last.hasMore && last.nextCursor ? last.nextCursor : undefined),
    enabled,
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: homeFeedRetry,
  })

  const { data, error, isFetchNextPageError, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = query

  const restartFirstPage = useCallback(async () => {
    queryClient.setQueryData<FeedData>(queryKey, keepFirstPage)
    await refetch()
    // queryKey is rebuilt each render; its parts are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryClient, refetch, ...queryKey])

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
    if (query.isSuccess && !isFetchNextPageError) restarts.current = 0
  }, [query.isSuccess, isFetchNextPageError, data])

  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || isFetchNextPageError) return
    void fetchNextPage({ cancelRefetch: false })
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage])

  const retryMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) return
    void fetchNextPage({ cancelRefetch: false })
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const [isRefreshing, setRefreshing] = useState(false)
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await restartFirstPage()
    } finally {
      setRefreshing(false)
    }
  }, [restartFirstPage])

  const items = useMemo(() => data?.pages.flatMap((p) => p.items ?? []) ?? [], [data])
  const lastPage = data?.pages[data.pages.length - 1]
  const firstPage = data?.pages[0]
  const hasMore = Boolean(lastPage?.hasMore && lastPage?.nextCursor)
  // Rows that did not change keep their object, so a new page draws only its new rows.
  const lastRows = useRef<HomeRow[]>([])
  const rows: HomeRow[] = useMemo(() => {
    const next = reuseHomeRows(
      lastRows.current,
      buildHomeRows(items, { hasMore, removedKeys, groupOperators: section === 'all' }),
    )
    lastRows.current = next
    return next
  }, [items, hasMore, removedKeys, section])

  const hasData = Boolean(data && data.pages.length > 0)
  // A lost session that is (or is about to be) restarted shows no error.
  const sessionLostPending = Boolean(
    error && isFeedSessionLost(error) && (query.isFetching || restarts.current < MAX_SILENT_RESTARTS),
  )
  const errorKind: HomeFeedErrorKind | null = error ? homeFeedErrorKind(error) : null

  return {
    rows,
    /** generatedAt of page one: the "since" for new listings. */
    since: firstPage?.generatedAt ?? null,
    sessionId: firstPage?.sessionId ?? null,
    personalized: firstPage?.personalized ?? false,
    location: firstPage?.location ?? null,
    hasMore,

    /** First open with nothing to show yet: the skeleton. */
    isInitialLoading: enabled && !hasData && query.isPending && !query.isError,
    /** First open failed: full-screen error with a retry. */
    isInitialError: !hasData && query.isError && !sessionLostPending,
    /** The server turned the new home off: show the old home. */
    isDisabled: Boolean(error && isHomeFeedDisabled(error)),
    /** Loaded, and the server has nothing for this tab. */
    isEmpty: hasData && rows.length === 0 && !hasMore,
    isRefreshing,
    isFetchingMore: isFetchingNextPage,
    /** A later page failed: inline error row with a retry. */
    isMoreError: hasData && isFetchNextPageError && !sessionLostPending,
    errorKind: sessionLostPending ? null : errorKind,
    restartCount,

    loadMore,
    retryMore,
    refresh,
    /** Retry after a first-load error. */
    retry: () => void refetch(),
  }
}
