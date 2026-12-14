/**
 * Plan 6.6, cards entering: each listing enters once, with a light rise and fade,
 * one after the other 45 ms apart for up to 7 cards. They enter again after the
 * section changes or the feed is refreshed (a new round).
 */
export const ENTER_STAGGER_MS = 45
/** Cards in one burst that get their own delay; later ones share the last delay. */
export const ENTER_STAGGER_CARDS = 7
/** Cards starting within this gap of the previous one belong to the same burst. */
export const ENTER_BURST_GAP_MS = 120

export interface EnterTracker {
  /** True when this card already entered in the current round. */
  has(key: string): boolean
  /** Marks the card as entered and gives its delay in ms, or null when it already entered. */
  claim(key: string): number | null
  /** Starts a new round: every card enters again. */
  reset(): void
}

export function createEnterTracker(now: () => number = Date.now): EnterTracker {
  let seen = new Set<string>()
  let burstIndex = 0
  let lastAt = Number.NEGATIVE_INFINITY
  return {
    has: (key) => seen.has(key),
    claim(key) {
      if (seen.has(key)) return null
      seen.add(key)
      const t = now()
      burstIndex = t - lastAt > ENTER_BURST_GAP_MS ? 0 : Math.min(burstIndex + 1, ENTER_STAGGER_CARDS - 1)
      lastAt = t
      return burstIndex * ENTER_STAGGER_MS
    },
    reset() {
      seen = new Set()
      burstIndex = 0
      lastAt = Number.NEGATIVE_INFINITY
    },
  }
}
