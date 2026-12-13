import { apiClient } from '../../../api/client'
import { getDeviceId } from './deviceId'

/** Server contract section 8 (GET/PUT /personalization, DELETE /personalization/data). */
export interface PersonalizationState {
  /** "إعلانات حسب اهتماماتك": on by default. */
  enabled: boolean
  updatedAt: string | null
}

async function deviceHeaders(): Promise<Record<string, string>> {
  const id = await getDeviceId()
  return id ? { 'X-Device-Id': id } : {}
}

/**
 * The privacy switch and the clear button, for an account or a guest
 * phone (the server keys a guest by the device id). Called only from the
 * settings section, which shows only while the new home is on. Every call
 * skips the global error toast: the section shows its own.
 */
export const personalizationApi = {
  async get(signal?: AbortSignal): Promise<PersonalizationState> {
    const res = await apiClient.get('/personalization', {
      signal,
      headers: await deviceHeaders(),
      skipErrorDialog: true,
    } as any)
    return { enabled: res.data?.enabled !== false, updatedAt: res.data?.updatedAt ?? null }
  },

  /** Turning it off also deletes the recorded interests and search history on the server. */
  async set(enabled: boolean): Promise<PersonalizationState> {
    const res = await apiClient.put('/personalization', { enabled }, {
      headers: await deviceHeaders(),
      skipErrorDialog: true,
    } as any)
    return { enabled: res.data?.enabled === true, updatedAt: res.data?.updatedAt ?? null }
  },

  /** "امسح بياناتي": deletes search history and interests only. The switch stays as it is. */
  async clearData(): Promise<void> {
    await apiClient.delete('/personalization/data', {
      headers: await deviceHeaders(),
      skipErrorDialog: true,
    } as any)
  },
}
