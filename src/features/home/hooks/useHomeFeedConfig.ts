import { useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedApi } from '../api/homeFeed'
import { homeFeedKeys, homeViewerKey } from './homeFeedKeys'

/** The server's last answer for this viewer, kept on the phone so the next open starts on the right home. */
export const homeConfigMemoryKey = (viewer: string) => `home-feed:last-config:v1:${viewer}`

async function readRemembered(viewer: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(homeConfigMemoryKey(viewer))) === '1'
  } catch {
    return false
  }
}

/**
 * Asks the server whether this viewer gets the new home (G15). Any failure,
 * or no answer yet, means the old home, so the app never lands on a broken
 * screen because of the flag.
 *
 * `enabled` is the server's answer only, and everything that talks to the
 * server or collects anything waits for it (privacy). `showNewHome` is what to
 * draw: the server's answer, or, until it comes, the answer it gave this viewer
 * last time, so a viewer of the new home does not see the old home first.
 * `isOff` is the server saying no; while it has not answered, or failed, both are false.
 */
export function useHomeFeedConfig() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const viewer = homeViewerKey(userId)
  const client = useQueryClient()

  const query = useQuery({
    queryKey: homeFeedKeys.config(viewer),
    queryFn: ({ signal }) => homeFeedApi.getConfig(signal),
    staleTime: 10 * 60 * 1000,
    retry: 1,
  })

  const isSettled = query.isSuccess || query.isError
  const memoryKey = homeFeedKeys.configMemory(viewer)
  const remembered = useQuery({
    queryKey: memoryKey,
    queryFn: () => readRemembered(viewer),
    staleTime: Infinity,
    // Only needed until the server answers.
    enabled: !isSettled,
  })

  const enabled = query.data?.enabled === true
  const answered = query.isSuccess
  useEffect(() => {
    if (!answered) return
    client.setQueryData(memoryKey, enabled)
    AsyncStorage.setItem(homeConfigMemoryKey(viewer), enabled ? '1' : '0').catch(() => {})
    // memoryKey is derived from viewer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, enabled, viewer, client])

  return {
    enabled,
    isOff: query.data?.enabled === false,
    /** True once the server answered or failed; until then show the old home. */
    isSettled,
    showNewHome: enabled || (!isSettled && remembered.data === true),
  }
}
