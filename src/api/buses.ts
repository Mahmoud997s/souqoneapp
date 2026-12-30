import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { BusesQueryContract } from '../types/contracts/busesQuery'
import { PaginatedResponse } from '../types/api.types'
import { BusListing, BusManufacturer, BusModel } from '../types/bus.types'
import type { MyListingsParams, PaginationMeta } from '../types/my-listings.types'

export { BusManufacturer, BusModel }

export interface BusStatusUpdatePayload {
  version: number
  status: string
}

export type BusUpdatePayload = Partial<BusListing> & {
  version?: number
}

export const busesApi = {
  getAll: (params?: BusesQueryContract, config?: AxiosRequestConfig) =>
    apiClient.get<PaginatedResponse<BusListing>>('/buses', { ...config, params }),
  /** A detail page reads the same answer with its fuller shape. */
  getById: <T = BusListing>(id: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(`/buses/${id}`, config),
  getSimilar: (id: string, limit = 8) =>
    apiClient.get<BusListing[]>(`/buses/${id}/similar`, { params: { limit } }),
  getMy: (params?: MyListingsParams) =>
    apiClient.get<{ items: BusListing[]; meta: PaginationMeta }>('/buses/my', { params }),
  create: (data: Partial<BusListing>) => apiClient.post<BusListing>('/buses', data),
  update: (id: string, data: BusUpdatePayload | BusStatusUpdatePayload) =>
    apiClient.patch<BusListing>(`/buses/${id}`, data),
  remove: (id: string) => apiClient.delete(`/buses/${id}`),
  addImages: (id: string, urls: string[]) => apiClient.post(`/buses/${id}/images`, { urls }),
  removeImage: (imageId: string) => apiClient.delete(`/buses/images/${imageId}`),

  getManufacturers: () =>
    apiClient.get<BusManufacturer[]>('/buses/manufacturers').then((res) => res.data),
  getModels: (manufacturerId: string) =>
    apiClient.get<BusModel[]>('/buses/models', { params: { manufacturerId } }).then((res) => res.data),
}
