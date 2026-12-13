import { useEffect, useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

/**
 * True while the app is in front (AppState "active"). Work that only matters
 * on screen, like polling or a looping animation, uses it to stop when the
 * phone is locked or another app is open.
 */
export function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active')
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => setActive(s === 'active'))
    return () => sub.remove()
  }, [])
  return active
}
