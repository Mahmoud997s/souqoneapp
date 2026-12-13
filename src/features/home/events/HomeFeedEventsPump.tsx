import { useEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { FLUSH_EVERY_MS } from './feedEventTypes'
import { flushFeedEvents, saveFeedEvents, setFeedEventsEnabled } from './feedEventsQueue'

/** Batches sent when the app goes to the background (5 x 50 events). */
const BACKGROUND_BATCHES = 5

/**
 * Sends the queued events every 10 seconds while the app is in front, and once
 * more when it goes to the background, then saves what is left (plan 6.4).
 * Mounted once at the root; `enabled` is the smart home flag for this viewer,
 * so with the flag off nothing is collected or sent.
 */
export function HomeFeedEventsPump({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    setFeedEventsEnabled(enabled)
    if (!enabled) return
    let timer: ReturnType<typeof setInterval> | null = null
    const start = () => {
      if (!timer) timer = setInterval(() => void flushFeedEvents(), FLUSH_EVERY_MS)
    }
    const stop = () => {
      if (timer) clearInterval(timer)
      timer = null
    }
    const onChange = (state: AppStateStatus) => {
      if (state === 'active') {
        start()
        return
      }
      stop()
      void flushFeedEvents(BACKGROUND_BATCHES).finally(() => void saveFeedEvents())
    }
    if (AppState.currentState === 'active') start()
    const sub = AppState.addEventListener('change', onChange)
    return () => {
      sub.remove()
      stop()
    }
  }, [enabled])
  return null
}
