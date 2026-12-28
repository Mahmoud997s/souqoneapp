import { useMemo, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { useDebounce } from '../../../hooks/useDebounce'
import { activeKeys, withAnswer, withFilter, withToggled } from '../model/filterRules'
import type { BrowseState, FilterKey, Filters, ListKey } from '../model/filters'
import type { BrowseSection } from '../model/section'

/** Typing asks the server once it rests this long. */
const TYPING_REST_MS = 400

export interface BrowseActions {
  setText: (text: string) => void
  /** The words are sent: by the keyboard's key, or by choosing them. */
  submitText: (text: string) => void
  setFilter: <Key extends FilterKey>(key: Key, value: Filters[Key] | undefined) => void
  /** On, or off when it already has this value. */
  toggleFilter: <Key extends FilterKey>(key: Key, value: Filters[Key]) => void
  /** One answer from a filter's list on or off. */
  toggleAnswer: (key: ListKey, value: string) => void
  setSort: (sort: string | null) => void
  /** All at once, from the filters' sheet. */
  apply: (filters: Filters, sort: string | null) => void
  clearFilters: () => void
}

type Update = (change: (now: BrowseState) => BrowseState) => void

/** What sets the filters and the order, the same wherever a page keeps them. */
export function filterActions(update: Update): Omit<BrowseActions, 'setText' | 'submitText'> {
  return {
    setFilter: (key, value) => update((now) => ({ ...now, filters: withFilter(now.filters, key, value) })),
    toggleFilter: (key, value) => update((now) => ({ ...now, filters: withToggled(now.filters, key, value) })),
    toggleAnswer: (key, value) => update((now) => ({ ...now, filters: withAnswer(now.filters, key, value) })),
    setSort: (sort) => update((now) => ({ ...now, sort })),
    apply: (filters, sort) => update((now) => ({ ...now, filters, sort })),
    clearFilters: () => update((now) => ({ ...now, filters: {} })),
  }
}

/** What a page shows and asks the server, and the ways to change it. */
export interface BrowsePageState {
  /** As the reader set it, shown at once. */
  state: BrowseState
  /** What the server is asked: the same, once the typing rests. */
  asked: BrowseState
  actions: BrowseActions
}

/**
 * What the reader asked the page for. It lives as long as the page; a link that opens the page again asks anew,
 * and coming back to it with no link of its own changes nothing.
 */
export function useBrowseState(section: BrowseSection): BrowsePageState {
  const params = useLocalSearchParams()
  const [state, setState] = useState(() => section.readRoute(params))
  const link = JSON.stringify(params)
  const [seenLink, setSeenLink] = useState(link)
  if (link !== seenLink) {
    setSeenLink(link)
    const asked = section.readRoute(params)
    if (asked.text || activeKeys(asked.filters).length > 0) setState(asked)
  }

  const actions = useMemo<BrowseActions>(() => {
    const setText = (text: string) => setState((now) => ({ ...now, text }))
    // The page asks as the reader types, so sending the words adds nothing.
    return { setText, submitText: setText, ...filterActions(setState) }
  }, [])

  // An emptied field asks at once: nobody waits for the end of a word.
  const { text, filters, sort } = state
  const rested = useDebounce(text, TYPING_REST_MS).trim()
  const searched = text.trim() ? rested : ''
  const asked = useMemo<BrowseState>(() => ({ text: searched, filters, sort }), [searched, filters, sort])
  return { state, asked, actions }
}
