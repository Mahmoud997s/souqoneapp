import { apiClient } from './client'

/** The kinds of favorite the app has a page for. */
const SHOWN_FAVORITE_TYPES = 'LISTING,BUS_LISTING,EQUIPMENT_LISTING,OPERATOR_LISTING,SPARE_PART,CAR_SERVICE'

export const favoritesApi = {
  getAll: () => apiClient.get('/favorites'),
  /** How many favorites the list holds in all, over the sections the app shows. */
  count: () =>
    apiClient.get<{ meta: { total: number } }>('/favorites', { params: { type: SHOWN_FAVORITE_TYPES, limit: 1 } }),
  ids: (type?: string) =>
    apiClient.get<string[]>('/favorites/ids', { params: type ? { type } : undefined }),
  /** Adds the favourite, or removes it when it is there already. */
  add: (entityType: string, entityId: string) =>
    apiClient.post<{ favorited: boolean }>(`/favorites/${entityType}/${entityId}`),
}
