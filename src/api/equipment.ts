import { AxiosRequestConfig } from 'axios'
import { apiClient } from './client'
import type { EquipmentQueryContract } from '../types/contracts/equipmentQuery'
import type { OperatorsQueryContract } from '../types/contracts/operatorsQuery'
import { EquipmentListing, OperatorListing } from '../types/equipment.types'
import type { ListingImage } from '../types/listing.types'
import { PaginatedResponse } from '../types/api.types'
import type { MyListingsParams, PaginatedResult } from '../types/my-listings.types'
import { EquipmentDetailApi, EquipmentSimilarItemApi } from '../types/equipmentDetailApi.types'

export interface EquipmentStatusUpdatePayload {
  version: number
  status: string
}

export type EquipmentCreatePayload = Partial<Omit<EquipmentListing, 'images'>> & {
  images?: string[] | ListingImage[]
}

export type EquipmentUpdatePayload = EquipmentCreatePayload & {
  version?: number
}

export const equipmentApi = {
  // Equipment Listings
  getAll: (params?: EquipmentQueryContract, config?: AxiosRequestConfig) =>
    apiClient.get<PaginatedResponse<EquipmentListing>>('/equipment', { ...config, params }),
  /** A detail page reads the same answer with its fuller shape. */
  getById: <T = EquipmentDetailApi>(id: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(`/equipment/${id}`, config),
  getSimilar: (id: string, limit = 8) =>
    apiClient.get<EquipmentSimilarItemApi[]>(`/equipment/${id}/similar`, { params: { limit } }),
  getMy: (params?: MyListingsParams) =>
    apiClient.get<PaginatedResult<EquipmentListing>>('/equipment/my', { params }),
  create: (data: EquipmentCreatePayload) => apiClient.post<EquipmentListing>('/equipment', data),
  update: (id: string, data: EquipmentUpdatePayload | EquipmentStatusUpdatePayload) =>
    apiClient.patch<EquipmentListing>(`/equipment/${id}`, data),
  remove: (id: string) => apiClient.delete<{ deleted: boolean }>(`/equipment/${id}`),
  addImages: (id: string, urls: string[]) => apiClient.post(`/equipment/${id}/images`, { urls }),
  removeImage: (imageId: string) => apiClient.delete(`/equipment/images/${imageId}`),

  // Operators
  getOperators: (params?: OperatorsQueryContract, config?: AxiosRequestConfig) =>
    apiClient.get<PaginatedResponse<OperatorListing>>('/operators', { ...config, params }),
  /** A detail page reads the same answer with its fuller shape. */
  getOperatorById: <T = OperatorListing>(id: string, config?: AxiosRequestConfig) =>
    apiClient.get<T>(`/operators/${id}`, config),
  getSimilarOperators: (id: string, limit = 8) =>
    apiClient.get<OperatorListing[]>(`/operators/${id}/similar`, { params: { limit } }),
  getMyOperators: () => apiClient.get<OperatorListing[]>('/operators/my'),
  createOperator: (data: Partial<OperatorListing>) => apiClient.post<OperatorListing>('/operators', data),
  updateOperator: (id: string, data: Partial<OperatorListing>) =>
    apiClient.patch<OperatorListing>(`/operators/${id}`, data),
  deleteOperator: (id: string, reason?: string) => apiClient.delete(`/operators/${id}`, { data: { reason } }),
  cancelOperatorDeletionRequest: (requestId: string) => apiClient.delete(`/operators/deletion-requests/${requestId}`),
  setOperatorAvailability: (id: string, isAvailableForWork: boolean) =>
    apiClient.patch<OperatorListing>(`/operators/${id}/availability`, { isAvailableForWork }),
}
