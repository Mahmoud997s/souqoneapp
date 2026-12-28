import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Keyboard } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useSearchHistory } from '../../../hooks/useSearchHistory'
import { parseSearchTabParam } from '../../../utils/search/searchTypes'
import { filterActions, type BrowsePageState } from '../../browse/hooks/useBrowseState'
import { activeKeys } from '../../browse/model/filterRules'
import type { BrowseId } from '../../browse/model/section'
import { trackFeedEvent } from '../../home/events/feedEventsQueue'
import { filterApplyEvent, searchEvent } from '../../home/events/searchEvents'
import { inSection, searchStateOf, type SearchState } from '../model/searchState'
import { SEARCH_SECTIONS } from '../model/sections'

/** A link to the tab may name a section and words; the section reads the rest of it as its own page does. */
function readLink(params: ReturnType<typeof useLocalSearchParams>): SearchState {
  const section = SEARCH_SECTIONS[parseSearchTabParam(params.category ?? params.entityType)]
  return searchStateOf(section, section.readRoute(params))
}

/**
 * The home learns from a sent search and from changed filters of one section. «All» names no section, and
 * what the tab opens with is not a change.
 */
function useFilterEvents({ section, filters }: SearchState) {
  const price = filters.price ?? filters.rate
  const event = filterApplyEvent(section, {
    minPrice: price?.[0] ?? undefined,
    maxPrice: price?.[1] ?? undefined,
    condition: filters.condition,
    governorateId: filters.governorate?.id,
    wilayaId: filters.wilaya?.id,
  })
  const signature = event ? JSON.stringify(event) : null
  const last = useRef(signature)
  useEffect(() => {
    if (signature === last.current) return
    last.current = signature
    if (event) trackFeedEvent(event)
  }, [signature, event])
}

/**
 * The search tab's state. The ads follow the words that were sent, not the ones being typed: typing only
 * brings suggestions.
 */
export function useSearchPage() {
  const params = useLocalSearchParams()
  const [search, setSearch] = useState(() => readLink(params))
  const link = JSON.stringify(params)
  const [seenLink, setSeenLink] = useState(link)
  if (link !== seenLink) {
    setSeenLink(link)
    const asked = readLink(params)
    if (asked.text || asked.section !== 'all' || activeKeys(asked.filters).length > 0) setSearch(asked)
  }
  const { addSearch } = useSearchHistory()
  const { section } = search

  const actions = useMemo<BrowsePageState['actions']>(
    () => ({
      // An emptied field takes the words off the ads too.
      setText: (draft) => setSearch((now) => ({ ...now, draft, text: draft ? now.text : '' })),
      submitText: (words) => {
        const term = words.trim()
        Keyboard.dismiss()
        setSearch((now) => ({ ...now, draft: term, text: term }))
        if (!term) return
        void addSearch(term)
        const event = searchEvent(section, term)
        if (event) trackFeedEvent(event)
      },
      ...filterActions((change) => setSearch((now) => ({ ...now, ...change(now) }))),
    }),
    [addSearch, section],
  )
  const openSection = useCallback((next: BrowseId) => setSearch((now) => inSection(now, next)), [])
  useFilterEvents(search)

  const { draft, text, filters, sort } = search
  // Its own object: the page asks the server again, and shows the results, only when this one changes.
  const asked = useMemo(() => ({ text, filters, sort }), [text, filters, sort])
  const page = useMemo<BrowsePageState>(() => ({ state: { text: draft, filters, sort }, asked, actions }), [draft, filters, sort, asked, actions])
  return { section, page, openSection }
}
