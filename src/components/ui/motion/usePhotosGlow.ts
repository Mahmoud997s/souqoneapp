import { useCallback, useEffect, useRef } from 'react'
import { cancelAnimation, Easing, runOnJS, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { useRepeat } from '../../../hooks/useRepeat'
import { useMayMove, useWhile, type PartOnScreen } from './useWhile'

export const GLOW = {
  /** How long the light takes to pass over a photo. */
  passMs: 1300,
  /** Before the first light, once the photos are on the screen. */
  restMs: 2000,
  /** From one light over pictures that lead somewhere to the next. */
  sectionsEveryMs: 30_000,
} as const
const PASS = { duration: GLOW.passMs, easing: Easing.linear }

interface GlowTimes {
  /** From the start of one light to the start of the next. */
  everyMs: number
  /** A part that comes back to the screen waits for the light it was due, and does not start over. */
  keepsTime: boolean
}

/**
 * One light for all the photos of a part: it waits, passes over them, and passes again. It waits on a timer: a wait
 * inside the movement would work out the place of every photo's light again on each frame of it.
 */
export function usePhotosGlow(onScreen: PartOnScreen, { everyMs, keepsTime }: GlowTimes): SharedValue<number> {
  const progress = useSharedValue(0)
  const firstDue = useRef<number | null>(null)

  const pass = useCallback(() => {
    progress.value = 0
    progress.value = withTiming(1, PASS)
  }, [progress])
  const passes = useRepeat(pass, everyMs)
  const start = useCallback(() => {
    const now = Date.now()
    if (!keepsTime || firstDue.current === null) firstDue.current = now + GLOW.restMs
    const untilDue = (firstDue.current - now) % everyMs
    passes.startIn(untilDue < 0 ? untilDue + everyMs : untilDue)
  }, [passes, everyMs, keepsTime])
  const stop = useCallback(() => {
    passes.stop()
    // Setting the value ends the movement, and leaves no light standing on a photo.
    progress.value = 0
  }, [passes, progress])

  useWhile(
    useMayMove(onScreen),
    () => {
      'worklet'
      runOnJS(start)()
    },
    () => {
      'worklet'
      runOnJS(stop)()
    },
  )
  useEffect(() => () => cancelAnimation(progress), [progress])
  return progress
}

const SECTIONS: GlowTimes = { everyMs: GLOW.sectionsEveryMs, keepsTime: true }

/** The light over pictures that lead somewhere: rare, and one for all of them on a page. */
export const useSectionsGlow = (onScreen: PartOnScreen) => usePhotosGlow(onScreen, SECTIONS)
