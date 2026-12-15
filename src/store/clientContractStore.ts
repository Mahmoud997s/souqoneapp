import { create } from 'zustand'
import { apiClient } from '../api/client'
import {
  CLIENT_CONTRACT_UPGRADE_MESSAGE,
  CLIENT_CONTRACT_VERSION,
} from '../constants/options/clientContract'
import { logWarn } from '../utils/safeLog'

export interface AppConfigResponse {
  minClientContract: number
}

interface ClientContractState {
  upgradeRequired: boolean
  minClientContract: number | null
  message: string
  lastCheckedAt: number | null
  requireUpgrade: (minClientContract?: number, message?: string) => void
  checkAppConfig: () => Promise<boolean>
  resetForTests: () => void
}

export const useClientContractStore = create<ClientContractState>((set) => ({
  upgradeRequired: false,
  minClientContract: null,
  message: CLIENT_CONTRACT_UPGRADE_MESSAGE,
  lastCheckedAt: null,

  requireUpgrade: (minClientContract, message) => {
    set((state) => ({
      upgradeRequired: true,
      minClientContract:
        typeof minClientContract === 'number' ? minClientContract : state.minClientContract,
      message: message && message.trim().length > 0 ? message : CLIENT_CONTRACT_UPGRADE_MESSAGE,
    }))
  },

  checkAppConfig: async () => {
    try {
      const { data } = await apiClient.get<AppConfigResponse>('/app/config', {
        skipErrorDialog: true,
      } as Record<string, unknown>)

      const minVersion =
        typeof data?.minClientContract === 'number' && Number.isFinite(data.minClientContract)
          ? data.minClientContract
          : null

      if (minVersion !== null && CLIENT_CONTRACT_VERSION < minVersion) {
        set({
          upgradeRequired: true,
          minClientContract: minVersion,
          message: CLIENT_CONTRACT_UPGRADE_MESSAGE,
          lastCheckedAt: Date.now(),
        })
        return false
      }

      set({
        upgradeRequired: false,
        minClientContract: minVersion,
        lastCheckedAt: Date.now(),
      })
      return true
    } catch (err) {
      // Network/unreachable /app/config must NOT block the app; it will retry on next foreground.
      logWarn('ClientContract:CheckAppConfigFailed', err)
      return true
    }
  },

  resetForTests: () => {
    set({
      upgradeRequired: false,
      minClientContract: null,
      message: CLIENT_CONTRACT_UPGRADE_MESSAGE,
      lastCheckedAt: null,
    })
  },
}))
