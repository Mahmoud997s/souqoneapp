import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedErrorKind, isFeedSessionLost } from '../api/homeFeed'
import type { HomeFeedCardItem, HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
import { ownNewListingItem, useOwnNewListingStore } from '../store/ownNewListingStore'
import { buildHomeRows } from '../utils/buildHomeRows'
import { homeViewerKey } from './homeFeedKeys'
import type { HomePlace } from './homeFirstPage'
import { useHomeFirstPage } from './useHomeFirstPage'
import { useHomeMorePages } from './useHomeMorePages'
import { useReusedRows } from './useReusedRows'

/** How many times in a row a lost session may restart the tab before it shows an error. */
const MAX_SILENT_RESTARTS = 2

const NO_ITEMS: HomeFeedCardItem[] = []

export interface UseHomeFeedOptions {
  section: HomeFeedSection
  place: HomePlace
  /** Listings removed while scrolling; they drop out of the rows at once. */
  removedKeys?: ReadonlySet<string>
}

/** G3: the user's own new listing, on top of their home for this session. */
function useOwnListing(section: HomeFeedSection): HomeFeedCardItem | null {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const listing = useOwnNewListingStore((s) => s.listing)
  return useMemo(() => ownNewListingItem(listing, userId, section), [listing, userId, section])
}

interface SessionState {
  error: Error | null
  /** Page one is here and no later page failed: the session works. */
  isWorking: boolean
  isRestarting: boolean
  /** Asks for page one with no cursor, which opens a new session. */
  restart: () => Promise<unknown>
}

/**
 * A lost session (410, or a cursor the server no longer reads) restarts the tab
 * silently from page one, as the contract says, at most MAX_SILENT_RESTARTS times
 * in a row. True while a restart is on its way, so no error shows meanwhile.
 */
function useSilentRestart({ error, isWorking, isRestarting, restart }: SessionState): boolean {
  const restarts = useRef(0)
  const isLost = error !== null && isFeedSessionLost(error)
  useEffect(() => {
    if (!isLost || restarts.current >= MAX_SILENT_RESTARTS) return
    restarts.current += 1
    void restart()
  }, [isLost, error, restart])
  useEffect(() => {
    if (isWorking) restarts.current = 0
  }, [isWorking])
  return isLost && (isRestarting || restarts.current < MAX_SILENT_RESTARTS)
}

/** The cards of page one and the later pages in memory, in order. */
function useFeedItems(shown: HomeFeedPage | null, laterPages: readonly HomeFeedPage[] | undefined): HomeFeedCardItem[] {
  const first = shown?.items ?? NO_ITEMS
  return useMemo(() => (laterPages ? first.concat(...laterPages.map((page) => page.items)) : first), [first, laterPages])
}

/**
 * One tab of the home's list (plan 6.1): page one, then the later pages. Each tab
 * and place has its own cache entry, so switching tabs keeps each tab's pages and
 * scroll (plan 6.3), and nothing refetches by itself. `refresh` (pull to refresh,
 * home tap on home) keeps what is on screen while a new session loads.
 */
export function useHomeFeed({ section, place, removedKeys }: UseHomeFeedOptions) {
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
  const own = useOwnListing(section)
  const first = useHomeFirstPage(viewer, section, place)
  const more = useHomeMorePages(viewer, section, place, first.page)
  const { page, picture, refetch } = first
  const shown = page ?? picture

  const error = first.error ?? more.error
  const isRestarting = useSilentRestart({
    error,
    isWorking: Boolean(page) && !error,
    isRestarting: first.isFetching,
    restart: refetch,
  })

  const [isRefreshing, setRefreshing] = useState(false)
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }, [refetch])
  const retry = useCallback(() => void refetch(), [refetch])

  const items = useFeedItems(shown, more.pages)
  const gapAt = more.hasPrevious ? (page?.items.length ?? null) : null
  const isPicture = picture !== null
  const rows = useReusedRows(
    useMemo(() => {
      if (!shown) return []
      const built = buildHomeRows(items, { hasMore: more.hasMore, removedKeys, gapAt, own })
      // A picture is page one alone: its last small card shows, but the feed is not over.
      return isPicture ? built.filter((row) => row.type !== 'end') : built
    }, [shown, items, more.hasMore, removedKeys, gapAt, own, isPicture]),
  )

  return {
    rows,
    /** generatedAt of page one: the "since" for new listings (none for a picture). */
    since: page?.generatedAt ?? null,
    /** None for a picture, so no impression is counted for it. */
    sessionId: page?.sessionId ?? null,
    location: shown?.location ?? null,
    hasMore: more.hasMore,
    /** P11: what shows is a copy; the live page is loading or failed. */
    isPicture,
    /** P9: listings let go at the top, before the first page still in memory. */
    droppedItems: more.droppedItems,

    /** Nothing to show yet: the skeleton. */
    isInitialLoading: first.isLoading,
    /** The first open failed with nothing to show: the error with a retry. */
    isInitialError: first.isFailed && !isRestarting,
    /** Loaded, and the server has nothing for this tab. */
    isEmpty: Boolean(page) && rows.length === 0 && !more.hasMore,
    isRefreshing,
    isFetchingMore: more.isFetchingMore,
    /** A later page failed: inline error row with a retry. */
    isMoreError: more.isMoreError && !isRestarting,
    isFetchingPrevious: more.isFetchingPrevious,
    isPreviousError: more.isPreviousError && !isRestarting,
    errorKind: error && !isRestarting ? homeFeedErrorKind(error) : null,

    loadMore: more.loadMore,
    retryMore: more.retryMore,
    loadPrevious: more.loadPrevious,
    refresh,
    retry,
  }
}
