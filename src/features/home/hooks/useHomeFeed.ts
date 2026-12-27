import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedErrorKind, isFeedSessionLost } from '../api/homeFeed'
import type { HomeFeedCardItem, HomeFeedPage, HomeFeedSection } from '../api/homeFeedTypes'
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
 * One tab of the home's list: page one, then the later pages. Each tab
 * and place has its own cache entry, so switching tabs keeps each tab's pages and
 * scroll, and nothing refetches by itself.
 */
export function useHomeFeed({ section, place, removedKeys }: UseHomeFeedOptions) {
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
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

  const retry = useCallback(() => void refetch(), [refetch])

  const isInitialError = first.isFailed && !isRestarting
  const isMoreError = more.isMoreError && !isRestarting
  const isPreviousError = more.isPreviousError && !isRestarting
  const isPicture = picture !== null
  const { loadMore, retryMore, loadPrevious } = more
  /** Whatever of the feed did not come. */
  const retryFailed = () => {
    if (isInitialError || isPicture) retry()
    else if (isMoreError) retryMore()
    else if (isPreviousError) loadPrevious()
  }

  const items = useFeedItems(shown, more.pages)
  const gapAt = more.hasPrevious ? (page?.items.length ?? null) : null
  const rows = useReusedRows(
    useMemo(
      () => buildHomeRows(items, { removedKeys, gapAt }),
      [items, removedKeys, gapAt],
    ),
  )

  return {
    rows,
    /** generatedAt of page one: the "since" for new listings (none for a picture). */
    since: page?.generatedAt ?? null,
    /** None for a picture, so no impression is counted for it. */
    sessionId: page?.sessionId ?? null,
    /** What shows is a copy; the live page is loading or failed. */
    isPicture,
    /** Listings let go at the top, before the first page still in memory. */
    droppedItems: more.droppedItems,

    /** Nothing to show yet: the skeleton. */
    isInitialLoading: first.isLoading,
    /** The first open failed with nothing to show: the error with a retry. */
    isInitialError,
    /** Loaded, and the server has nothing for this tab. */
    isEmpty: Boolean(page) && rows.length === 0 && !more.hasMore,
    /** The server has no more ads than the ones shown. A picture does not know. */
    isEnd: Boolean(page) && rows.length > 0 && !more.hasMore,
    isFetchingMore: more.isFetchingMore,
    /** A later page failed: inline error row with a retry. */
    isMoreError,
    isPreviousError,
    errorKind: error && !isRestarting ? homeFeedErrorKind(error) : null,

    loadMore,
    retryMore,
    loadPrevious,
    retry,
    retryFailed,
  }
}
