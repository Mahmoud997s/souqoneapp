import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { searchApi } from '../../../api/search'
import { searchQueryKeys } from '../../../hooks/searchQueryKeys'
import { useDebounce } from '../../../hooks/useDebounce'
import { deviceIdHeaders } from '../../../services/deviceId'
import { fieldsOf, textField } from '../../../utils/fields'
import { parseListEnvelope } from '../../../utils/parseListEnvelope'
import { entityTypeForTab, isSearchEntityType, SEARCH_TYPES } from '../../../utils/search/searchTypes'
import type { BrowseId } from '../../browse/model/section'
import type { SectionId } from '../../../constants/sectionNames'

/** The server suggests from the second letter on. */
export const LEAST_LETTERS = 2
const TYPING_REST_MS = 200
const MOST = 6

export interface Suggestion {
  id: string
  title: string
  /** The section of the ad it comes from, when the answer names one the app has. */
  section: SectionId | null
}

const sectionOf = (type: unknown): SectionId | null => (isSearchEntityType(type) ? SEARCH_TYPES[type].tabId : null)

function readSuggestions(answer: unknown): Suggestion[] {
  return parseListEnvelope<unknown>(answer).items.flatMap((item) => {
    const { id, title, entityType } = fieldsOf(item)
    const words = textField(title)?.trim()
    return words ? [{ id: `${textField(id) ?? words}`, title: words, section: sectionOf(entityType) }] : []
  })
}

/** Titles of ads that match what is being typed, in the section the search stands on. */
export function useSuggestions(typed: string, section: BrowseId) {
  const term = typed.trim()
  const rested = useDebounce(term, TYPING_REST_MS)
  const query = useQuery({
    queryKey: [...searchQueryKeys.autocomplete(), rested, section],
    queryFn: async ({ signal }) => {
      const { data } = await searchApi.autocomplete(
        { q: rested, limit: MOST, entityType: entityTypeForTab(section) },
        { signal, headers: await deviceIdHeaders(), skipErrorDialog: true },
      )
      return readSuggestions(data)
    },
    enabled: rested.length >= LEAST_LETTERS,
    // The last words' suggestions stand until the new ones arrive.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
  return {
    items: query.data ?? [],
    isLoading: query.data === undefined && !query.isError,
    isError: query.isError,
    retry: () => void query.refetch(),
  }
}
