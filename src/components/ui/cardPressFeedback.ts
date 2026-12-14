import { createContext, useContext } from 'react'

/**
 * Press handlers a card's own buttons pass on, so a parent can answer the
 * finger (the home's card shrink, plan 6.6) without watching every touch with
 * a gesture of its own. Pressable and TouchableOpacity already know when a
 * press starts and when the scroll takes the touch away, so the parent gets
 * one call in and one call out per press and nothing while the list scrolls.
 *
 * Outside a provider the hook returns an empty object, so a card spreads it
 * onto its buttons and behaves exactly as before.
 */
export interface CardPressFeedback {
  onPressIn?: () => void
  onPressOut?: () => void
  /**
   * How long a still finger waits before the press starts (TouchableOpacity's and
   * Pressable's names for it). A touch that starts a scroll is taken by the list
   * before then, so no press (and no press animation) starts at all.
   */
  delayPressIn?: number
  unstable_pressDelay?: number
}

const NONE: CardPressFeedback = Object.freeze({})

const CardPressFeedbackContext = createContext<CardPressFeedback>(NONE)

export const CardPressFeedbackProvider = CardPressFeedbackContext.Provider

export function useCardPressFeedback(): CardPressFeedback {
  return useContext(CardPressFeedbackContext)
}
