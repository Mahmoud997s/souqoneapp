import { useEffect, useMemo, useRef, useState } from 'react'
import type { HomeFeedSection } from '../api/homeFeedTypes'
import type { HomeMotionValue } from './HomeCardMotion'
import { createEnterTracker } from './homeEnterTracker'

/** Cards enter once per round (plan 6.6). Another section or a finished refresh starts a new one. */
export function useEnterRounds(section: HomeFeedSection, isRefreshing: boolean, reduceMotion: boolean): HomeMotionValue {
  const [tracker] = useState(createEnterTracker)
  const [round, setRound] = useState(0)
  const enteredSection = useRef(section)
  const wasRefreshing = useRef(isRefreshing)
  useEffect(() => {
    const isNewSection = enteredSection.current !== section
    const isRefreshDone = wasRefreshing.current && !isRefreshing
    enteredSection.current = section
    wasRefreshing.current = isRefreshing
    if (isNewSection || isRefreshDone) {
      tracker.reset()
      setRound((r) => r + 1)
    }
  }, [section, isRefreshing, tracker])
  return useMemo(() => ({ tracker, round, reduceMotion }), [tracker, round, reduceMotion])
}
