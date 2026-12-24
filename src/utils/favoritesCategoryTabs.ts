import { SECTION_NAMES, type SectionId } from '../constants/sectionNames'

export type FavoritesTabId = 'all' | Exclude<SectionId, 'operators'>

export interface FavoritesCategoryFilter {
  id: FavoritesTabId
  label: string
}

export const FAVORITES_CATEGORY_FILTERS: readonly FavoritesCategoryFilter[] = [
  { id: 'all', label: 'الكل' },
  { id: 'cars', label: SECTION_NAMES.cars },
  { id: 'services', label: SECTION_NAMES.services },
  { id: 'parts', label: SECTION_NAMES.parts },
  { id: 'buses', label: SECTION_NAMES.buses },
  { id: 'equipment', label: SECTION_NAMES.equipment },
]

/**
 * Normalizes a route `?tab=` param (canonical ID or legacy Arabic label) into a safe FavoritesTabId.
 */
export function normalizeFavoritesTabParam(rawTab?: string | string[] | null): FavoritesTabId {
  const candidate = Array.isArray(rawTab) ? rawTab[0] : rawTab
  if (typeof candidate !== 'string') return 'all'
  const tab = candidate.trim()
  return FAVORITES_CATEGORY_FILTERS.find(({ id, label }) => tab === id || tab === label)?.id ?? 'all'
}

/**
 * Matches a favorited card's category against the active Favorites tab filter.
 * Operators appear in both 'all' and 'equipment' tabs without adding a separate tab.
 */
export function matchesFavoritesCategoryFilter(
  category: string | undefined,
  activeTab: FavoritesTabId
): boolean {
  if (category === 'jobs' || category === 'transport') return false
  if (activeTab === 'all') return true
  if (activeTab === 'equipment') {
    return category === 'equipment' || category === 'operators'
  }
  return category === activeTab
}
