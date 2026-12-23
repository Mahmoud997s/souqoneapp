import { apiClient } from './client'

export const favoritesApi = {
  getAll: () => apiClient.get('/favorites'),
  ids: (type?: string) =>
    apiClient.get<string[]>('/favorites/ids', { params: type ? { type } : undefined }),
  /** Adds the favourite, or removes it when it is there already. */
  add: (entityType: string, entityId: string) =>
    apiClient.post<{ favorited: boolean }>(`/favorites/${entityType}/${entityId}`),
}
