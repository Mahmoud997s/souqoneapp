import { apiClient } from './client'
import {
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
  CLIENT_CONTRACT_VERSION,
} from '../constants/options/clientContract'
import { useClientContractStore } from '../store/clientContractStore'
import { logWarn } from '../utils/safeLog'

export interface AppConfigResponse {
  minClientContract: number
}

export async function fetchAppConfig(): Promise<AppConfigResponse> {
  const { data } = await apiClient.get<AppConfigResponse>('/app/config', {
    skipErrorDialog: true,
  } as Record<string, unknown>)
  return data
}

export async function checkClientContractConfig(): Promise<boolean> {
  try {
    const data = await fetchAppConfig()
    const minVersion =
      typeof data?.minClientContract === 'number' && Number.isFinite(data.minClientContract)
        ? data.minClientContract
        : null

    if (minVersion !== null && CLIENT_CONTRACT_VERSION < minVersion) {
      useClientContractStore.getState().requireUpgrade(minVersion, CLIENT_CONTRACT_UPGRADE_MESSAGE)
      return false
    }

    useClientContractStore.getState().markCompatible(minVersion)
    return true
  } catch (err) {
    // Network/unreachable /app/config must NOT block the app; it will retry on next foreground.
    logWarn('ClientContract:CheckAppConfigFailed', err)
    return true
  }
}
