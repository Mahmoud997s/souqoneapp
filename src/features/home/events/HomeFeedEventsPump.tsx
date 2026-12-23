import { useEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { FLUSH_EVERY_MS } from './feedEventTypes'
import { flushFeedEvents, saveFeedEvents, setFeedEventsOwner } from './feedEventsQueue'

/** Batches sent when the app goes to the background (5 x 50 events). */
const BACKGROUND_BATCHES = 5

/**
 * Sends the queued events every 10 seconds while the app is in front, and once
 * more when it goes to the background, then saves what is left (plan 6.4).
 * Mounted once at the root; `viewer` is null while the smart home is off for them,
 * and then nothing is collected or sent.
 */
export function HomeFeedEventsPump({ viewer }: { viewer: string | null }) {
  useEffect(() => {
    setFeedEventsOwner(viewer)
    if (!viewer) return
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
  }, [viewer])
  return null
}
