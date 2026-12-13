import { useEffect, useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { homeFeedApi } from '../api/homeFeed'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { homeFeedKeys, homeViewerKey } from './homeFeedKeys'

/** Plan D9: ask once a minute while the home is open. */
export const NEW_ADS_POLL_MS = 60 * 1000

function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active')
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => setActive(s === 'active'))
    return () => sub.remove()
  }, [])
  return active
}

export interface UseNewAdsCountOptions {
  section: HomeFeedSection
  /** generatedAt of the tab's first page. No value, no polling. */
  since: string | null
  /** The home screen is on screen (focused). */
  enabled: boolean
}

/**
 * "New listings" pill (plan 6.3). Polls only while the home is on screen and
 * the app is in front, so a phone in a pocket asks nothing. A failed check
 * keeps the last count and the pill stays quiet: it never shows an error.
 */
export function useNewAdsCount({ section, since, enabled }: UseNewAdsCountOptions) {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const appActive = useAppActive()
  const on = enabled && appActive && Boolean(since)

  const query = useQuery({
    queryKey: homeFeedKeys.newCount(homeViewerKey(userId), section, since),
    queryFn: ({ signal }) => homeFeedApi.getNewCount(section, since as string, signal),
    enabled: on,
    refetchInterval: on ? NEW_ADS_POLL_MS : false,
    refetchIntervalInBackground: false,
    staleTime: NEW_ADS_POLL_MS / 2,
    retry: false,
  })

  return {
    count: query.data?.count ?? 0,
    /** The server stopped counting at its cap ("99+"). */
    capped: query.data?.capped ?? false,
  }
}
