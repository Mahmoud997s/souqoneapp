import type { FeedEventInput, FeedEventSection } from './feedEventTypes'
import { MAX_SEARCH_QUERY } from './feedEventTypes'

const SECTIONS: readonly string[] = ['cars', 'buses', 'equipment', 'parts', 'services', 'operators'] satisfies FeedEventSection[]

/** The search tab as an event section; «الكل» has none (the contract needs one section). */
export function eventSection(tabId: string): FeedEventSection | null {
  return SECTIONS.includes(tabId) ? (tabId as FeedEventSection) : null
}

/** A submitted search, or null when it can't be sent (no text, or the «الكل» tab). */
export function searchEvent(tabId: string, query: string): FeedEventInput | null {
  const section = eventSection(tabId)
  const text = query.trim().slice(0, MAX_SEARCH_QUERY)
  if (!section || !text) return null
  return { type: 'search', section, query: text }
}

/** The search filters the server keeps (contract section 7). Anything else stays on the device. */
export interface SearchEventFilters {
  minPrice?: number
  maxPrice?: number
  condition?: string
  governorateId?: number
  wilayaId?: number
}

/** Applied filters as an event, or null when none is set or the tab has no section. */
export function filterApplyEvent(tabId: string, filters: SearchEventFilters): FeedEventInput | null {
  const section = eventSection(tabId)
  if (!section) return null
  const out: Record<string, string | number> = {}
  for (const key of ['minPrice', 'maxPrice', 'governorateId', 'wilayaId'] as const) {
    const value = filters[key]
    if (typeof value === 'number' && Number.isFinite(value)) out[key] = value
  }
  if (filters.condition) out.condition = filters.condition
  if (Object.keys(out).length === 0) return null
  return { type: 'filter_apply', section, filters: out }
}
