import { useCallback, useEffect, useRef } from 'react'
import {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { useAppReducedMotion } from '../../../utils/listing-detail/useAppReducedMotion'
import { HOME } from '../homeTokens'

const { turnMs, glowMs, glowRestMs, tilesGlowEveryMs } = HOME.motion
const TURN = { duration: turnMs, easing: Easing.linear }
const PASS = { duration: glowMs, easing: Easing.linear }

/** When a part of the home may move: it is on the screen, its page is open, and motion is not reduced. */
interface PartOnScreen {
  areShown: SharedValue<boolean>
  isPageOpen: boolean
}

/** Runs one movement, on the UI thread, only while its part may move. */
function useWhileOnScreen({ areShown, isPageOpen }: PartOnScreen, start: () => void, stop: () => void) {
  const isStill = useAppReducedMotion()
  const mayMove = isPageOpen && !isStill
  useAnimatedReaction(
    () => mayMove && areShown.value,
    (moves, movedBefore) => {
      if (moves === movedBefore) return
      if (moves) start()
      else stop()
    },
  )
}

/** One turn for the light on the edges of all the quick picks. It stops where it is, and goes on from there. */
export function useEdgeTurn(onScreen: PartOnScreen): SharedValue<number> {
  const turn = useSharedValue(0)
  useWhileOnScreen(
    onScreen,
    () => {
      'worklet'
      turn.value = withRepeat(withTiming(turn.value + 1, TURN), -1)
    },
    () => {
      'worklet'
      cancelAnimation(turn)
    },
  )
  useEffect(() => () => cancelAnimation(turn), [turn])
  return turn
}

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
function usePhotosGlow(onScreen: PartOnScreen, { everyMs, keepsTime }: GlowTimes): SharedValue<number> {
  const progress = useSharedValue(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const firstDue = useRef<number | null>(null)

  const start = useCallback(() => {
    const pass = () => {
      timer.current = setTimeout(pass, everyMs)
      progress.value = 0
      progress.value = withTiming(1, PASS)
    }
    const now = Date.now()
    if (!keepsTime || firstDue.current === null) firstDue.current = now + glowRestMs
    const untilDue = (firstDue.current - now) % everyMs
    timer.current = setTimeout(pass, untilDue < 0 ? untilDue + everyMs : untilDue)
  }, [progress, everyMs, keepsTime])
  const stop = useCallback(() => {
    clearTimeout(timer.current)
    // Setting the value ends the movement, and leaves no light standing on a photo.
    progress.value = 0
  }, [progress])

  useWhileOnScreen(
    onScreen,
    () => {
      'worklet'
      runOnJS(start)()
    },
    () => {
      'worklet'
      runOnJS(stop)()
    },
  )
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      cancelAnimation(progress)
    },
    [progress],
  )
  return progress
}

const CARDS: GlowTimes = { everyMs: glowRestMs + glowMs, keepsTime: false }
const TILES: GlowTimes = { everyMs: tilesGlowEveryMs, keepsTime: true }

/** The light over the quick picks' photos. */
export const useCardGlow = (onScreen: PartOnScreen) => usePhotosGlow(onScreen, CARDS)

/** The light over the sections' pictures. */
export const useTilesGlow = (onScreen: PartOnScreen) => usePhotosGlow(onScreen, TILES)
