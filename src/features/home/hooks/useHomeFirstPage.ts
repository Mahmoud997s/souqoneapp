import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { saveHomeFeedSnapshot } from '../utils/homeFeedSnapshot'
import { homeFirstPageOptions, homeSnapshotOptions, type HomePlace } from './homeFirstPage'

/**
 * Page one of a tab (plan 6.1): the start of a session. It can't be read again
 * without opening a new session, so it is always kept, and it refetches only when asked.
 */
export function useHomeFirstPage(viewer: string, section: HomeFeedSection, place: HomePlace) {
  const queryClient = useQueryClient()
  const live = useQuery(homeFirstPageOptions(viewer, section, place))
  const stored = useQuery(homeSnapshotOptions(viewer, section))
  const page = live.data

  useEffect(() => {
    const snapshot = page && saveHomeFeedSnapshot(viewer, section, page)
    if (snapshot) queryClient.setQueryData(homeSnapshotOptions(viewer, section).queryKey, snapshot)
  }, [page, viewer, section, queryClient])

  /** A picture of page one: no load more and no impressions come from it. */
  const picture = page ? null : (stored.data?.page ?? null)
  const hasNothing = !page && !picture
  return {
    page,
    picture,
    error: live.error,
    refetch: live.refetch,
    isFetching: live.isFetching,
    isLoading: hasNothing && (stored.isPending || live.isPending),
    isFailed: hasNothing && !stored.isPending && live.isError,
  }
}
