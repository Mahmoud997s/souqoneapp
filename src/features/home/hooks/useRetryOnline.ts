import { useEffect, useRef } from 'react'
import type { useHomeFeed } from './useHomeFeed'

/** When the connection comes back, asks again for what failed without it. */
export function useRetryOnline(isOnline: boolean, feed: ReturnType<typeof useHomeFeed>) {
  const wasOnline = useRef(isOnline)
  useEffect(() => {
    if (isOnline && !wasOnline.current) {
      if (feed.isInitialError || feed.isPicture) feed.retry()
      else if (feed.isMoreError) feed.retryMore()
      else if (feed.isPreviousError) feed.loadPrevious()
    }
    wasOnline.current = isOnline
  }, [isOnline, feed])
}
