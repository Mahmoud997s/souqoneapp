import { apiClient } from './client'
import { UploadResponse } from '../types/api.types'

function postUploadFile(
  path: string,
  formData: FormData,
  signal?: AbortSignal,
  onUploadProgress?: (progress: number) => void
) {
  return apiClient.post<UploadResponse>(path, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    transformRequest: (data) => data,
    signal,
    onUploadProgress: onUploadProgress
      ? (evt) => {
          if (evt.total && evt.total > 0) {
            onUploadProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)))
          }
        }
      : undefined,
  })
}

export const uploadsApi = {
  single:   (formData: FormData, signal?: AbortSignal, onUploadProgress?: (progress: number) => void) =>
              postUploadFile('/uploads', formData, signal, onUploadProgress),
  chat:     (formData: FormData, signal?: AbortSignal, onUploadProgress?: (progress: number) => void) =>
              postUploadFile('/uploads/chat', formData, signal, onUploadProgress),
  multiple: (formData: FormData) =>
              apiClient.post<UploadResponse[]>('/uploads/multiple', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                transformRequest: (data) => data,
              }),
}
