export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface UploadResponse {
  url: string
  key: string
}

export interface NotificationItem {
  id: string
  title: string
  body: string
  type: string
  isRead: boolean
  data?: Record<string, unknown>
  createdAt: string
}

export interface PaymentResponse {
  checkoutUrl: string
  sessionId: string
}
