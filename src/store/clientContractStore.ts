import { create } from 'zustand'
import { CLIENT_CONTRACT_UPGRADE_MESSAGE } from '../constants/options/clientContract'

interface ClientContractState {
  upgradeRequired: boolean
  minClientContract: number | null
  message: string
  lastCheckedAt: number | null
  requireUpgrade: (minClientContract?: number, message?: string) => void
  markCompatible: (minClientContract: number | null) => void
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
      lastCheckedAt: Date.now(),
    }))
  },

  markCompatible: (minClientContract) => {
    set({
      upgradeRequired: false,
      minClientContract,
      lastCheckedAt: Date.now(),
    })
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
