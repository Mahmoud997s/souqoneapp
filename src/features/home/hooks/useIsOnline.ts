import { useSyncExternalStore } from 'react'
import { onlineManager } from '@tanstack/react-query'

/**
 * Online / offline from TanStack's onlineManager. The phone's real state
 * reaches it through NetInfo once that build is installed; before that it
 * always says online, so the offline bar simply never shows.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
    () => true,
  )
}
