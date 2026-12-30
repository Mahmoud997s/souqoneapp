import { favoriteTypesOf } from '../utils/favoriteCard'
import { apiClient } from './client'

export const favoritesApi = {
  /** One page, newest first. `type` takes one favorite type or a comma list. */
  list: (params: { type: string; page: number; limit: number }) => apiClient.get('/favorites', { params }),
  /** How many favorites the list holds in all, over the sections the app shows. */
  count: () =>
    apiClient.get<{ meta: { total: number } }>('/favorites', { params: { type: favoriteTypesOf('all'), limit: 1 } }),
  ids: (type?: string) =>
    apiClient.get<string[]>('/favorites/ids', { params: type ? { type } : undefined }),
  /** Adds the favourite, or removes it when it is there already. */
  add: (entityType: string, entityId: string) =>
    apiClient.post<{ favorited: boolean }>(`/favorites/${entityType}/${entityId}`),
}
