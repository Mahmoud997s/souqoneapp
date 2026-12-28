import type { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { SearchEntityType } from '../utils/search/searchTypes'

/** Derived from the search type registry (src/utils/search/searchTypes.ts); jobs are not searchable. */
export type EntityType = SearchEntityType
export type SortBy = 'price:asc' | 'price:desc'

/** A question to «all»: a few ads of every section. */
export interface SearchParams {
  view: 'sections'
  limit: number
  q?: string
  governorateId?: number
  wilayaId?: number
  minPrice?: number
  maxPrice?: number
  condition?: string
  dealType?: string
  /** The newest first without it. */
  sortBy?: SortBy
}

/** How a request is made; what is asked is in its own argument. */
type RequestOptions = Pick<AxiosRequestConfig, 'signal' | 'headers' | 'timeout' | 'skipErrorDialog'>

export const searchApi = {
  search: (params: SearchParams, config?: RequestOptions) => apiClient.get('/search', { ...config, params }),
  autocomplete: (params: { q: string; limit: number; entityType?: EntityType }, config?: RequestOptions) =>
    apiClient.get('/search/autocomplete', { ...config, params }),
}
