import { useEffect } from 'react'
import { useSearchHistoryStore } from '../store/searchHistoryStore'

/** The clear button on the search tab. The list on screen is empty either way. */
const clearHistory = () => useSearchHistoryStore.getState().clear().catch(() => undefined)

export function useSearchHistory() {
  const history = useSearchHistoryStore((s) => s.terms)
  const hydrate = useSearchHistoryStore((s) => s.hydrate)
  const addSearch = useSearchHistoryStore((s) => s.add)
  const removeSearch = useSearchHistoryStore((s) => s.remove)

  useEffect(() => void hydrate(), [hydrate])

  return { history, addSearch, removeSearch, clearHistory }
}
