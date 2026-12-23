import { onlineManager, queryOptions } from '@tanstack/react-query'
import { shouldRetryQuery } from '../../../api/queryClient'
import { homeFeedApi, isFeedNetworkError, isFeedRateLimited, isFeedSessionLost } from '../api/homeFeed'
import type { HomeFeedLocationParams, HomeFeedSection } from '../api/homeFeedTypes'
import { HomeFeedContractError } from '../api/parseHomeFeed'
import { readHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { homeFeedKeys, homeLocationKey } from './homeFeedKeys'

/** A feed session lives 30 idle minutes on the server; the pages here live as long. */
export const HOME_FEED_GC_TIME_MS = 30 * 60 * 1000

/** The home's place. The home asks for nothing until it is known, so it never asks twice for one open. */
export interface HomePlace {
  ready: boolean
  params: HomeFeedLocationParams
}

export function homeFeedRetry(failureCount: number, error: Error): boolean {
  if (error instanceof HomeFeedContractError || isFeedSessionLost(error) || isFeedRateLimited(error)) return false
  // Offline: retrying now only fails again. The list retries when the net returns.
  if (isFeedNetworkError(error) && !onlineManager.isOnline()) return false
  return shouldRetryQuery(failureCount, error)
}

/** Page one of a tab. The list and the modules read the same entry, so opening the home is one request. */
export function homeFirstPageOptions(viewer: string, section: HomeFeedSection, { ready, params }: HomePlace) {
  return queryOptions({
    queryKey: homeFeedKeys.feed(viewer, section, homeLocationKey(params)),
    queryFn: ({ signal }) => homeFeedApi.getFeed({ section, cursor: null, location: params, signal }),
    enabled: ready,
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: homeFeedRetry,
  })
}

/**
 * The page one that stands in until the live one comes: the phone's copy from the
 * last open, then this tab's latest page whatever its place, so a new place
 * replaces the old one without a blank home between them.
 */
export function homeSnapshotOptions(viewer: string, section: HomeFeedSection) {
  return queryOptions({
    queryKey: homeFeedKeys.feedSnapshot(viewer, section),
    queryFn: () => readHomeFeedSnapshot(viewer, section),
    staleTime: Infinity,
    gcTime: HOME_FEED_GC_TIME_MS,
    retry: false,
  })
}
