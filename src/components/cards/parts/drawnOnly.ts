/** For what a card only draws: the card's own button reads it out and takes its touches. */
export const DRAWN_ONLY = {
  pointerEvents: 'none',
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const
