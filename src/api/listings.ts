import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { CarsQuery } from '../types/contracts/carsQuery'
import { Listing } from '../types/listing.types'
import type { CarBackendPayload } from '../utils/cars/carWizardSubmitHelpers'
import { PaginatedResponse } from '../types/api.types'
import { PaginationMeta } from '../types/my-listings.types'

export const listingsApi = {
  getAll:    (params?: CarsQuery, config?: AxiosRequestConfig) =>
               apiClient.get<PaginatedResponse<Listing>>('/listings', { ...config, params }),
  /** A detail page reads the same answer with its fuller shape. */
  getById:   <T = Listing>(id: string, config?: AxiosRequestConfig) =>
               apiClient.get<T>(`/listings/${id}`, config),
  getSimilar: (id: string, limit = 8)          => apiClient.get<Listing[]>(`/listings/${id}/similar`, { params: { limit } }),
  getMy:     (params?: { page?: number; limit?: number; status?: string }) =>
               apiClient.get<{ items: Listing[]; meta: PaginationMeta }>('/listings/my', { params }),
  create:    (data: CarBackendPayload) =>
               apiClient.post<Listing>('/listings', data),

  update:    (id: string, data: Partial<CarBackendPayload>) =>
               apiClient.patch<Listing>(`/listings/${id}`, data),
  updateStatus: (id: string, action: 'submit' | 'mark-sold' | 'archive' | 'restore', version: number) => 
    apiClient.post(`/listings/${id}/${action}`, { version }),
  remove:    (id: string)                      => apiClient.delete(`/listings/${id}`),
}
