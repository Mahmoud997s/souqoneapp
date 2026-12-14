import { createContext, useContext } from 'react'

/**
 * Card motion in a list (smart home plan 6.6). A list that wants its cards to
 * react to touches, like the heart pop, provides this; the same cards elsewhere
 * in the app keep their current behaviour. Card photos never move with the scroll.
 */
export interface CardMotionListValue {
  /** Read once by the list: with reduced motion nothing pops. */
  reduceMotion: boolean
}

const CardMotionListContext = createContext<CardMotionListValue | null>(null)

export const CardMotionListProvider = CardMotionListContext.Provider

/** Whether the card is inside a list that turned card motion on (the smart home feed). */
export function useCardMotionList(): { inList: boolean; reduceMotion: boolean } {
  const motion = useContext(CardMotionListContext)
  return { inList: motion !== null, reduceMotion: Boolean(motion?.reduceMotion) }
}
