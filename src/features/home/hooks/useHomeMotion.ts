import { useEffect } from 'react'
import { cancelAnimation, Easing, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated'
import { GLOW, usePhotosGlow, useSectionsGlow } from '../../../components/ui/motion/usePhotosGlow'
import { useMayMove, useWhile, type PartOnScreen } from '../../../components/ui/motion/useWhile'
import { useAppActive } from '../../../hooks/useAppActive'
import { HOME } from '../homeTokens'

const TURN = { duration: HOME.motion.turnMs, easing: Easing.linear }

/** One turn for the light on the edges of all the quick picks. It stops where it is, and goes on from there. */
export function useEdgeTurn(onScreen: PartOnScreen): SharedValue<number> {
  const turn = useSharedValue(0)
  useWhile(
    useMayMove(onScreen),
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

const CARDS = { everyMs: GLOW.restMs + GLOW.passMs, keepsTime: false }

/** The light over the quick picks' photos. */
export const useCardGlow = (onScreen: PartOnScreen) => usePhotosGlow(onScreen, CARDS)

/** The light over the sections' pictures and over the banners, which stand right above them. */
export const useTilesGlow = useSectionsGlow

/** Whether the banners may turn by themselves. A turn is a scroll and no animation, so another app in front has to stop it too. */
export const useMayTurn = ({ areShown, isPageOpen }: PartOnScreen) => useMayMove({ areShown, isPageOpen: useAppActive() && isPageOpen })
