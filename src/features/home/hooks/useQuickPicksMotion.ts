import { useEffect } from 'react'
import {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { useAppReducedMotion } from '../../../utils/listing-detail/useAppReducedMotion'
import { HOME } from '../homeTokens'

const { turnMs, glowMs, glowRestMs } = HOME.quickPicksMotion
const TURN = { duration: turnMs, easing: Easing.linear }
const PASS = { duration: glowMs, easing: Easing.linear }

/** When the quick picks may move: they are on the screen, their page is open, and motion is not reduced. */
export interface QuickPicksOnScreen {
  areShown: SharedValue<boolean>
  isPageOpen: boolean
}

/** Runs one movement of the quick picks, on the UI thread, only while they may move. */
function useWhileOnScreen({ areShown, isPageOpen }: QuickPicksOnScreen, start: () => void, stop: () => void) {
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
export function useEdgeTurn(onScreen: QuickPicksOnScreen): SharedValue<number> {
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

/** One light for the photos of all the quick picks: it passes over them, rests, and passes again. */
export function useCardGlow(onScreen: QuickPicksOnScreen): SharedValue<number> {
  const progress = useSharedValue(0)
  useWhileOnScreen(
    onScreen,
    () => {
      'worklet'
      progress.value = withRepeat(withDelay(glowRestMs, withTiming(1, PASS)), -1)
    },
    () => {
      'worklet'
      // Setting the value ends the movement, and leaves no light standing on a card.
      progress.value = 0
    },
  )
  useEffect(() => () => cancelAnimation(progress), [progress])
  return progress
}
