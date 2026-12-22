import type { QueryClient } from '@tanstack/react-query'
import { forgetHomeFeedSnapshots } from '../utils/homeFeedSnapshot'
import { homeFeedKeys } from './homeFeedKeys'

/**
 * Drops the home pages, in memory and the phone's copy of page one (P11), after a change that makes
 * them wrong for this viewer. The phone's copy goes first: an open home reads it again at once.
 */
export async function dropHomeFeed(queryClient: QueryClient, viewer: string): Promise<void> {
  await forgetHomeFeedSnapshots(viewer)
  await queryClient.resetQueries({ queryKey: [...homeFeedKeys.all, 'feed'] })
}
