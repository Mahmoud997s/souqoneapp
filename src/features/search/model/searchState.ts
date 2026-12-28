import type { BrowseState } from '../../browse/model/filters'
import type { BrowseId, BrowseSection } from '../../browse/model/section'

/** What the search tab holds: where it looks, what is written, what was sent, and how the ads are narrowed. */
export interface SearchState extends BrowseState {
  section: BrowseId
  /** What stands in the field. The ads follow `text`, which is what was sent. */
  draft: string
}

export function searchStateOf(section: BrowseSection, { text, filters, sort }: BrowseState): SearchState {
  return { section: section.id, draft: text, text, filters, sort }
}

/** Another section keeps the words and the place. Its own filters and order start anew. */
export function inSection(now: SearchState, section: BrowseId): SearchState {
  const { governorate, wilaya } = now.filters
  return { ...now, section, filters: { governorate, wilaya }, sort: null }
}
