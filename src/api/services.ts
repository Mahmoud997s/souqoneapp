import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import { Service } from '../types/listing.types'
import type { ServiceBackendPayload } from '../utils/services/serviceWizardSubmitHelpers'
import type { ServiceDetailResponse } from '../types/serviceDetailResponse.types'
import { PaginatedResponse } from '../types/api.types'
import { PaginationMeta } from '../types/my-listings.types'

export const servicesApi = {
  getAll:  (params?: Record<string, unknown>) =>
             apiClient.get<PaginatedResponse<Service>>('/services', { params }),
  getById: (id: string, config?: AxiosRequestConfig) =>
             apiClient.get<ServiceDetailResponse>(`/services/${id}`, config),
  getSimilar: (id: string, limit = 8) =>
             apiClient.get<Service[]>(`/services/${id}/similar`, { params: { limit } }),
  getMy:   (params?: { page?: number; limit?: number }) =>
             apiClient.get<{ items: Service[]; meta: PaginationMeta }>('/services/my', { params }),
  create:  (data: ServiceBackendPayload | Record<string, unknown>) =>
             apiClient.post<Service>('/services', data),
  update:  (id: string, data: Partial<ServiceBackendPayload> | Record<string, unknown>) =>
             apiClient.patch<Service>(`/services/${id}`, data),
  remove:  (id: string) => apiClient.delete(`/services/${id}`),
}

