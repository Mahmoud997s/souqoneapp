import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useDebounce } from '../../../hooks/useDebounce'
import type { BrowseState } from '../model/filters'
import type { BrowseSection } from '../model/section'

/** Taps close together ask the server once. */
const REST_MS = 400

/** How many ads these filters would show, or null until it is known. */
export function useDraftCount(section: BrowseSection, asked: BrowseState): number | null {
  const rested = useDebounce(asked, REST_MS)
  const { key, read } = useMemo(() => section.request(rested), [section, rested])
  const { data } = useQuery({
    queryKey: [...key, 'count'],
    queryFn: ({ signal }) => read({ page: 1, limit: 1, signal }),
    select: ({ total }) => total,
  })
  return rested === asked ? (data ?? null) : null
}
