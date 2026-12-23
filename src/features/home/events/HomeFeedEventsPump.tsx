import { useEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { FLUSH_EVERY_MS } from './feedEventTypes'
import { flushFeedEvents, forgetFeedEventsOf, saveFeedEvents, setFeedEventsOwner } from './feedEventsQueue'

/** Batches sent when the app goes to the background (5 x 50 events). */
const BACKGROUND_BATCHES = 5

interface HomeFeedEventsPumpProps {
  viewer: string
  /** The server let this viewer into the smart home. */
  isOn: boolean
  /** The server said no for this viewer. Not the opposite of `isOn`: it may not have answered yet. */
  isOff: boolean
}

/**
 * Sends the queued events every 10 seconds while the app is in front, and once
 * more when it goes to the background, then saves what is left (plan 6.4).
 * Mounted once at the root. Until the server lets the viewer into the smart home
 * nothing is collected or sent; what they saved is deleted only when it says no.
 */
export function HomeFeedEventsPump({ viewer, isOn, isOff }: HomeFeedEventsPumpProps) {
  useEffect(() => {
    if (isOff) forgetFeedEventsOf(viewer).catch(() => undefined)
  }, [viewer, isOff])

  useEffect(() => {
    setFeedEventsOwner(isOn ? viewer : null)
    if (!isOn) return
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
  }, [viewer, isOn])
  return null
}
