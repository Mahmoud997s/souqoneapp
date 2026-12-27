import { useSyncExternalStore } from 'react'
import { onlineManager } from '@tanstack/react-query'

/**
 * Whether the phone has a connection, from TanStack's onlineManager. A build without NetInfo tells it
 * nothing, so there it always says yes and the offline bar never shows.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
    () => true,
  )
}
