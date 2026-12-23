import { useCallback, useRef, useState } from 'react'
import type { MyListingItem } from '../types/my-listings.types'
import { myListingKey } from '../utils/myListingKey'

/** Which of the owner's listings are waiting for the server. A listing takes one action at a time. */
export function useBusyListings() {
  // The ref answers a second press before the state is drawn.
  const running = useRef(new Set<string>())
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(new Set())

  const runBusy = useCallback(async (item: MyListingItem, work: () => Promise<void>) => {
    const key = myListingKey(item)
    if (running.current.has(key)) return
    running.current.add(key)
    setBusyKeys(new Set(running.current))
    try {
      await work()
    } finally {
      running.current.delete(key)
      setBusyKeys(new Set(running.current))
    }
  }, [])

  const isBusy = useCallback((item: MyListingItem) => busyKeys.has(myListingKey(item)), [busyKeys])

  return { isBusy, runBusy }
}
