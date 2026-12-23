import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'

const STORAGE_KEY = '@souqone_recent_searches'
const MAX_TERMS = 10

/**
 * The searches the user typed on this phone, newest first. One copy for the whole app: the search
 * tab stays open behind other screens, and a copy of its own would come back, and be saved again,
 * after the settings or a logout cleared the list.
 */
interface SearchHistoryState {
  terms: string[]
  /** True once the saved list was read from the phone, or was replaced. */
  hydrated: boolean
  hydrate: () => Promise<void>
  add: (term: string) => Promise<void>
  remove: (term: string) => Promise<void>
  /** Rejects when the phone could not delete the saved list, so nobody is told it is gone. */
  clear: () => Promise<void>
}

/** Anything unreadable counts as nothing saved. */
function parseSaved(raw: string | null): string[] {
  try {
    const saved: unknown = raw ? JSON.parse(raw) : null
    return Array.isArray(saved) ? saved.filter((term): term is string => typeof term === 'string') : []
  } catch {
    return []
  }
}

/** A list that could not be saved still works until the app closes. */
const save = (terms: string[]) => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(terms)).catch(() => undefined)

export const useSearchHistoryStore = create<SearchHistoryState>((set, get) => ({
  terms: [],
  hydrated: false,
  hydrate: async () => {
    if (get().hydrated) return
    const raw = await AsyncStorage.getItem(STORAGE_KEY).catch(() => null)
    // The list may have been cleared while the phone was reading.
    if (!get().hydrated) set({ terms: parseSaved(raw), hydrated: true })
  },
  add: async (term) => {
    const added = term.trim()
    if (!added) return
    await get().hydrate()
    const others = get().terms.filter((saved) => saved.toLowerCase() !== added.toLowerCase())
    set({ terms: [added, ...others].slice(0, MAX_TERMS) })
    await save(get().terms)
  },
  remove: async (term) => {
    await get().hydrate()
    set({ terms: get().terms.filter((saved) => saved !== term) })
    await save(get().terms)
  },
  clear: async () => {
    set({ terms: [], hydrated: true })
    await AsyncStorage.removeItem(STORAGE_KEY)
  },
}))
