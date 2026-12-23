import { useCallback } from 'react'
import { toastService } from '../../../store/toastStore'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import { HOME_FEED_TEXTS } from '../utils/homeFeedTexts'

interface HomeRefreshOptions {
  section: HomeFeedSection
  isOnline: boolean
  /** Says whether the new ads came. */
  refreshFeed: () => Promise<boolean>
  refreshModules: () => Promise<void>
}

/** A fresh page, asked for by the reader, who is told how it went. The ads on the screen stay meanwhile. */
export function useHomeRefresh({ section, isOnline, refreshFeed, refreshModules }: HomeRefreshOptions) {
  return useCallback(async () => {
    if (!isOnline) {
      toastService.show({ kind: 'error', title: HOME_FEED_TEXTS.refreshOffline })
      return
    }
    // The modules come with "all", which is this section's page or is asked for beside it.
    if (section !== 'all') void refreshModules()
    const isFresh = await refreshFeed()
    toastService.show(
      isFresh
        ? { kind: 'success', title: HOME_FEED_TEXTS.refreshed }
        : { kind: 'error', title: HOME_FEED_TEXTS.refreshFailed },
    )
  }, [section, isOnline, refreshFeed, refreshModules])
}
