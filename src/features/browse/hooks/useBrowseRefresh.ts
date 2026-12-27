import { useCallback } from 'react'
import { usePullToRefresh } from '../../../hooks/usePullToRefresh'
import { toastService } from '../../../store/toastStore'
import { BROWSE_TEXTS as T } from '../browseTexts'

const say = (kind: 'success' | 'error', title: string) => toastService.show({ kind, title })

/** New ads, asked for by the reader, who is told how it went. The ads on the screen stay meanwhile. */
export function useBrowseRefresh(refresh: () => Promise<boolean>, isOnline: boolean) {
  const ask = useCallback(async () => {
    if (!isOnline) return say('error', T.refreshOffline)
    return (await refresh()) ? say('success', T.refreshed) : say('error', T.refreshFailed)
  }, [refresh, isOnline])
  return usePullToRefresh(ask)
}
