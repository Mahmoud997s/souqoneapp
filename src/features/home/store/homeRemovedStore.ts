import { create } from 'zustand'

/**
 * Listings that went away while the user scrolls the home (plan 6.3
 * "إعلان اتشال"): a card that opened onto a removed listing, or the user's
 * own delete. The home drops them at once; the server leaves them out of
 * the next session anyway. Keys are the contract keys, e.g. CAR:123.
 */
interface HomeRemovedState {
  keys: ReadonlySet<string>
  markRemoved: (key: string) => void
  clear: () => void
}

export const useHomeRemovedStore = create<HomeRemovedState>((set) => ({
  keys: new Set<string>(),
  markRemoved: (key) =>
    set((s) => {
      if (s.keys.has(key)) return s
      const next = new Set(s.keys)
      next.add(key)
      return { keys: next }
    }),
  clear: () => set({ keys: new Set<string>() }),
}))
