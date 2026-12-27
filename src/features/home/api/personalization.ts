import { apiClient } from '../../../api/client'
import { deviceIdHeaders } from '../../../services/deviceId'

export interface PersonalizationState {
  /** "إعلانات حسب اهتماماتك": on by default. */
  enabled: boolean
  updatedAt: string | null
}

/**
 * The privacy switch and the clear button, for an account or a guest phone (the server knows a
 * guest by the device id). The settings show their own errors, so no call opens the global one.
 */
export const personalizationApi = {
  async get(signal?: AbortSignal): Promise<PersonalizationState> {
    const res = await apiClient.get('/personalization', {
      signal,
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    })
    return { enabled: res.data?.enabled !== false, updatedAt: res.data?.updatedAt ?? null }
  },

  /** Turning it off also deletes the recorded interests and search history on the server. */
  async set(enabled: boolean): Promise<PersonalizationState> {
    const res = await apiClient.put('/personalization', { enabled }, {
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    })
    return { enabled: res.data?.enabled === true, updatedAt: res.data?.updatedAt ?? null }
  },

  /** "امسح بياناتي": deletes search history and interests only. The switch stays as it is. */
  async clearData(): Promise<void> {
    await apiClient.delete('/personalization/data', {
      headers: await deviceIdHeaders(),
      skipErrorDialog: true,
    })
  },
}
