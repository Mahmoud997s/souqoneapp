import { useCallback, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../../../store/authStore'
import { toastService } from '../../../store/toastStore'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'
import { homeViewerKey } from './homeFeedKeys'
import { homeFirstPageOptions, type HomePlace } from './homeFirstPage'

interface HomeRefreshOptions {
  section: HomeFeedSection
  isOnline: boolean
  /** Gives the place to ask with, read again when the home follows the phone. */
  refreshPlace: () => Promise<HomePlace>
}

/** A fresh page, asked for by the reader, who is told how it went. The ads on the screen stay meanwhile. */
export function useHomeRefresh({ section, isOnline, refreshPlace }: HomeRefreshOptions) {
  const queryClient = useQueryClient()
  const viewer = homeViewerKey(useAuthStore((s) => s.user?.id ?? null))
  const [isRefreshing, setRefreshing] = useState(false)

  const refresh = useCallback(async () => {
    if (!isOnline) {
      toastService.show({ kind: 'error', title: HOME_FEED_TEXTS.refreshOffline })
      return
    }
    setRefreshing(true)
    const place = await refreshPlace()
    const ask = (of: HomeFeedSection) =>
      queryClient.fetchQuery({ ...homeFirstPageOptions(viewer, of, place), staleTime: 0 }).then(
        () => true,
        () => false,
      )
    // The modules come with "all", which is this section's page or is asked for beside it.
    if (section !== 'all') void ask('all')
    const isFresh = await ask(section)
    setRefreshing(false)
    toastService.show(
      isFresh
        ? { kind: 'success', title: HOME_FEED_TEXTS.refreshed }
        : { kind: 'error', title: HOME_FEED_TEXTS.refreshFailed },
    )
  }, [section, isOnline, refreshPlace, queryClient, viewer])
  return { refresh, isRefreshing }
}
