import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { ServicesQuery } from '../types/contracts/servicesQuery'
import { Service } from '../types/listing.types'
import type { ServiceBackendPayload } from '../utils/services/serviceWizardSubmitHelpers'
import type { ServiceDetailResponse } from '../types/serviceDetailResponse.types'
import { PaginatedResponse } from '../types/api.types'
import type { MyListingsParams, PaginationMeta } from '../types/my-listings.types'

export const servicesApi = {
  getAll:  (params?: ServicesQuery, config?: AxiosRequestConfig) =>
             apiClient.get<PaginatedResponse<Service>>('/services', { ...config, params }),
  getById: (id: string, config?: AxiosRequestConfig) =>
             apiClient.get<ServiceDetailResponse>(`/services/${id}`, config),
  getSimilar: (id: string, limit = 8) =>
             apiClient.get<Service[]>(`/services/${id}/similar`, { params: { limit } }),
  getMy:   (params?: MyListingsParams) =>
             apiClient.get<{ items: Service[]; meta: PaginationMeta }>('/services/my', { params }),
  create:  (data: ServiceBackendPayload) =>
             apiClient.post<Service>('/services', data),
  update:  (id: string, data: Partial<ServiceBackendPayload>) =>
             apiClient.patch<Service>(`/services/${id}`, data),
  remove:  (id: string) => apiClient.delete(`/services/${id}`),
  archive: (id: string, version: number) => apiClient.post<Service>(`/services/${id}/archive`, { version }),
  restore: (id: string, version: number) => apiClient.post<Service>(`/services/${id}/restore`, { version }),
}

