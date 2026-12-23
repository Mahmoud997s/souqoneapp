import { useEffect, useRef } from 'react'
import { cancelAnimation, withTiming, type SharedValue } from 'react-native-reanimated'

const MOVE = { duration: 250 }

/**
 * Keeps the chosen item of a track in sight: at once when the track is first measured or its
 * sizes change, and with a slide when another item is chosen.
 */
export function useTrackFocus(offset: SharedValue<number>, index: number | undefined, stop: number | null) {
  const shownIndex = useRef(index)

  useEffect(() => {
    if (stop === null) return
    const isAnotherItem = shownIndex.current !== index
    shownIndex.current = index
    cancelAnimation(offset)
    offset.value = isAnotherItem ? withTiming(stop, MOVE) : stop
  }, [offset, index, stop])
}
