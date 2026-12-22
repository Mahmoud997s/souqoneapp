import { apiClient } from './client'
import type { SearchEntityType } from '../screens/search/searchTypes'

/** Derived from the search type registry (src/screens/search/searchTypes.ts); jobs are not searchable. */
export type EntityType = SearchEntityType
export type SortBy = 'newest' | 'price:asc' | 'price:desc' | 'createdAt:desc'
export type SearchViewMode = 'sections'

export interface SearchParams {
  q?: string
  entityType?: EntityType
  view?: SearchViewMode
  governorateId?: number
  wilayaId?: number
  minPrice?: number
  maxPrice?: number
  condition?: string
  make?: string
  dealType?: string
  /** Operators index only. */
  availableNow?: boolean
  sortBy?: SortBy
  page?: number
  limit?: number
}

export const searchApi = {
  search:       (params: SearchParams)      => apiClient.get('/search', { params }),
  autocomplete: (q: string, limit = 8)     => apiClient.get('/search/autocomplete', { params: { q, limit }, skipErrorDialog: true }),
}
