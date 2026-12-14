import NetInfo, { type NetInfoState } from '@react-native-community/netinfo'
import { onlineManager } from '@tanstack/react-query'

/**
 * True unless the phone says it has no connection or no internet.
 *
 * NetInfo reports `isInternetReachable: null` until its first check ends, so
 * unknown counts as online: the app never shows "no internet" on a guess.
 */
export function isReachable(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false
}

let installed = false

/**
 * Feeds the phone's real connection state into TanStack Query's onlineManager
 * (plan D10). Screens read online/offline from onlineManager, so only this file
 * imports the native module. Queries keep `networkMode: 'always'` (see
 * queryClient.ts), so an offline request still fails into the screen's own
 * error state as before; what this adds is an accurate offline signal and a
 * refetch of stale queries when the connection comes back.
 */
export function installOnlineManager(): void {
  if (installed) return
  installed = true
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(isReachable(state))
    }),
  )
}
