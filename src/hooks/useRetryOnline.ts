import { useEffect, useEffectEvent, useRef } from 'react'

/** When the connection comes back, asks again for what failed without it. */
export function useRetryOnline(isOnline: boolean, retryFailed: () => void) {
  const wasOnline = useRef(isOnline)
  const onReturn = useEffectEvent(retryFailed)
  useEffect(() => {
    if (isOnline && !wasOnline.current) onReturn()
    wasOnline.current = isOnline
  }, [isOnline])
}
