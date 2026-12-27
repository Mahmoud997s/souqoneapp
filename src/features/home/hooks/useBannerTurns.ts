import { useCallback, useMemo, useRef } from 'react'
import { runOnJS, type SharedValue } from 'react-native-reanimated'
import { useWhile } from '../../../components/ui/motion/useWhile'
import { useRepeat } from '../../../hooks/useRepeat'
import { HOME } from '../homeTokens'

const { turnEveryMs, turnAfterTouchMs } = HOME.banner

/**
 * Calls `turn` from time to time while the row may turn by itself, and not under a finger.
 * Give what it returns to the row, so it knows of the finger.
 */
export function useBannerTurns(mayTurn: SharedValue<boolean> | null, turn: () => void) {
  const turns = useRepeat(turn, turnEveryMs)
  const isOn = useRef(false)
  const setOn = useCallback(
    (next: boolean) => {
      isOn.current = next
      if (next) turns.startIn(turnEveryMs)
      else turns.stop()
    },
    [turns],
  )
  useWhile(
    mayTurn,
    () => {
      'worklet'
      runOnJS(setOn)(true)
    },
    () => {
      'worklet'
      runOnJS(setOn)(false)
    },
  )

  return useMemo(() => {
    const release = () => {
      if (isOn.current) turns.startIn(turnAfterTouchMs)
    }
    // A swipe takes the touch away from the row: it ends as a drag, and a tap as a touch.
    return {
      onTouchStart: turns.stop,
      onScrollBeginDrag: turns.stop,
      onTouchEnd: release,
      onTouchCancel: release,
      onScrollEndDrag: release,
    }
  }, [turns])
}
