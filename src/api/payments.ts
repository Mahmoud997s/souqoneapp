import { apiClient } from './client'
import { PaymentResponse } from '../types/api.types'

export const paymentsApi = {
  subscribe: (planId: string) => apiClient.post<PaymentResponse>('/payments/subscribe', { planId }),
}
