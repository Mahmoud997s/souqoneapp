import type { UnifiedCardItem } from '../../types/unified-card.types'
import { cardKey } from '../cardItemHelpers'
import { uniqueBy } from '../pagedItems'
import { logWarn } from '../safeLog'
import { SEARCH_TYPES, resolveSearchHitType, type SearchHit } from './searchTypes'

/** Types already reported in this session, so a page of them is one line in the log. */
const reportedTypes = new Set<string>()

function reportUnknownType(hit: SearchHit): void {
  const type = String(hit?._entityType || hit?.entityType || hit?.type || hit?.category || '')
  if (reportedTypes.has(type)) return
  reportedTypes.add(type)
  logWarn('searchCards', new Error(`Unknown search hit type "${type}" (not shown)`))
}

/** The cards of the search's hits. A type the app has no section for (jobs, or a newer one) is left out. */
export function searchCards(hits: readonly SearchHit[]): UnifiedCardItem[] {
  const cards = hits.flatMap((hit) => {
    const type = resolveSearchHitType(hit)
    if (type) return [SEARCH_TYPES[type].mapHit(hit)]
    if (hit) reportUnknownType(hit)
    return []
  })
  return uniqueBy(cards, cardKey)
}
