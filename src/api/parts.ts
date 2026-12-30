import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { PartsQueryContract } from '../types/contracts/partsQuery'
import { Part, ListingImage } from '../types/listing.types'
import { PaginatedResponse } from '../types/api.types'
import type { MyListingsParams } from '../types/my-listings.types'

export type PartMutationPayload = Partial<Omit<Part, 'images'>> & {
  images?: string[] | ListingImage[]
}

export const partsApi = {
  getAll:  (params?: PartsQueryContract, config?: AxiosRequestConfig) =>
             apiClient.get<PaginatedResponse<Part>>('/parts', { ...config, params }),
  getById: (id: string, config?: AxiosRequestConfig) =>
             apiClient.get<Part>(`/parts/${id}`, config),
  getSimilar: (id: string, limit = 8) =>
             apiClient.get<Part[]>(`/parts/${id}/similar`, { params: { limit } }),
  /** The server answers a plain array without a page, and an envelope with one. */
  getMy:   (params?: MyListingsParams) => apiClient.get<Part[] | { items: Part[] }>('/parts/my', { params }),
  create:  (data: PartMutationPayload) => apiClient.post<Part>('/parts', data),
  update:  (id: string, data: PartMutationPayload) => apiClient.patch<Part>(`/parts/${id}`, data),
  remove:  (id: string) => apiClient.delete(`/parts/${id}`),
  archive: (id: string, version: number) => apiClient.post<Part>(`/parts/${id}/archive`, { version }),
  restore: (id: string, version: number) => apiClient.post<Part>(`/parts/${id}/restore`, { version }),
  markSold: (id: string, version: number) => apiClient.post<Part>(`/parts/${id}/mark-sold`, { version }),
}

