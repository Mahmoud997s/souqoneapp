import { create } from 'zustand'

/**
 * The user's own listings that left the public lists while the home is open (plan 6.3
 * "إعلان اتشال"). The home drops them at once; the server leaves them out of
 * the next session anyway. Keys are the contract keys, e.g. CAR:123.
 */
interface HomeRemovedState {
  keys: ReadonlySet<string>
  markRemoved: (key: string) => void
  /** The listing is active again, so the home may show it. */
  markReturned: (key: string) => void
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
  markReturned: (key) =>
    set((s) => (s.keys.has(key) ? { keys: new Set([...s.keys].filter((removed) => removed !== key)) } : s)),
  clear: () => set({ keys: new Set<string>() }),
}))
