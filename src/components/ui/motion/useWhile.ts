import { useAnimatedReaction, useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { useAppReducedMotion } from '../../../hooks/useAppReducedMotion'

/** When a part of a page may move: it is on the screen, its page is open, and motion is not reduced. */
export interface PartOnScreen {
  areShown: SharedValue<boolean>
  isPageOpen: boolean
}

export function useMayMove({ areShown, isPageOpen }: PartOnScreen): SharedValue<boolean> {
  const isStill = useAppReducedMotion()
  const mayMove = isPageOpen && !isStill
  return useDerivedValue(() => mayMove && areShown.value)
}

/** Runs one movement only while it may move. Both functions are called on the UI thread. */
export function useWhile(mayMove: SharedValue<boolean> | null, start: () => void, stop: () => void) {
  useAnimatedReaction(
    () => mayMove?.value ?? false,
    (moves, movedBefore) => {
      if (moves === movedBefore) return
      if (moves) start()
      else stop()
    },
  )
}
