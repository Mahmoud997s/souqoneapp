import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedApi } from '../api/homeFeed'
import { homeFeedKeys, homeViewerKey } from './homeFeedKeys'

/**
 * Asks the server whether this viewer gets the new home (G15). Any failure,
 * or no answer yet, means the old home, so the app never lands on a broken
 * screen because of the flag.
 */
export function useHomeFeedConfig() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const viewer = homeViewerKey(userId)

  const query = useQuery({
    queryKey: homeFeedKeys.config(viewer),
    queryFn: ({ signal }) => homeFeedApi.getConfig(signal),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  })

  return {
    enabled: query.data?.enabled === true,
    /** True once the server answered or failed; until then show the old home. */
    isSettled: query.isSuccess || query.isError,
  }
}
