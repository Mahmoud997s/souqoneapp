import { create } from 'zustand'

export type TermsGateReason = 'startup' | 'action_blocked' | null

interface TermsGateState {
  visible: boolean
  reason: TermsGateReason
  dismissedVersion: string | null
  openFromStartup: (currentTermsVersion: string) => void
  openFromActionError: () => void
  dismissForBrowsing: (currentTermsVersion?: string | null) => void
  close: () => void
  reset: () => void
}

export const useTermsGateStore = create<TermsGateState>((set, get) => ({
  visible: false,
  reason: null,
  dismissedVersion: null,

  openFromStartup: (currentTermsVersion) => {
    const state = get()
    if (!currentTermsVersion || state.visible) return
    if (state.dismissedVersion === currentTermsVersion) return
    set({ visible: true, reason: 'startup' })
  },

  openFromActionError: () => {
    set({ visible: true, reason: 'action_blocked' })
  },

  dismissForBrowsing: (currentTermsVersion) => {
    set({
      visible: false,
      reason: null,
      dismissedVersion: currentTermsVersion ?? get().dismissedVersion,
    })
  },

  close: () => {
    set({ visible: false, reason: null })
  },

  reset: () => {
    set({ visible: false, reason: null, dismissedVersion: null })
  },
}))
