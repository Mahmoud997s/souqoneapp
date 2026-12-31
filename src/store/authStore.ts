import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import * as SecureStore from 'expo-secure-store'
import { authApi } from '../api/auth'
import { User } from '../types/auth.types'
import {
  clearAllUserData,
  clearLocalUserDraftsAndHistory,
  type ClearUserDataOptions,
} from '../services/clearUserData'
import { readSessionUser, saveSessionUser } from '../services/sessionUserCache'
import { logWarn } from '../utils/safeLog'
import { keepingPresses } from '../utils/switchPresses'
import { useBlockedStore } from './blockedStore'
import { useTermsGateStore } from './termsGateStore'
import { toastService } from './toastStore'
import { usePendingVerificationStore } from './pendingVerificationStore'

export type ActiveAuthScreen = 'login' | 'register' | 'verify-email' | null

export const LAST_USER_ID_KEY = '@souqone_last_user_id'

async function clearDraftsIfUserChanged(nextUserId?: string): Promise<void> {
  if (!nextUserId) return
  try {
    const prevUserId = await AsyncStorage.getItem(LAST_USER_ID_KEY)
    if (prevUserId && prevUserId !== nextUserId) {
      await clearLocalUserDraftsAndHistory()
    }
  } catch (error) {
    logWarn('authStore:CheckLastUserId', error)
  }
}

async function persistLastUserId(userId?: string): Promise<void> {
  if (!userId) return
  try {
    await AsyncStorage.setItem(LAST_USER_ID_KEY, userId)
  } catch (error) {
    logWarn('authStore:PersistLastUserId', error)
  }
}

/**
 * Drafts may outlive a session only when their owner is on record, so that another account's
 * sign-in removes them.
 */
async function recordDraftOwner(userId?: string): Promise<boolean> {
  await persistLastUserId(userId)
  return Boolean(await AsyncStorage.getItem(LAST_USER_ID_KEY).catch(() => null))
}

interface AuthState {
  user: User | null
  isLoggedIn: boolean
  isGuest: boolean
  isLoading: boolean
  /** The server has not yet confirmed the stored session: asked again when the app returns or reconnects. */
  sessionPendingRevalidate: boolean
  activeAuthScreen: ActiveAuthScreen
  setActiveAuthScreen: (screen: ActiveAuthScreen) => void
  setAuth: (
    user: User,
    accessToken: string,
    refreshToken: string,
    opts?: { mode?: 'login' | 'register'; silent?: boolean }
  ) => Promise<void>
  setGuest: (isGuest: boolean) => void
  logout: (options?: ClearUserDataOptions) => Promise<void>
  initialize: () => Promise<void>
  revalidateSession: () => Promise<void>
  updateUser: (updates: Partial<User>) => void
}

let inFlightRevalidate: Promise<void> | null = null
/** Counts sign-ins and sign-outs, so an answer about the session before one is dropped. */
let sessionEpoch = 0

/**
 * Asks the server who the stored session belongs to. Only the API client signs out (it removes the
 * tokens when the server rejects them): a failure that leaves them keeps the session as it was.
 */
async function syncSessionUserFromMe(
  set: (partial: Partial<AuthState>) => void,
  logScope: string
): Promise<void> {
  const epoch = sessionEpoch
  const withPresses = keepingPresses()
  try {
    const res = await authApi.me()
    const data = res.data as { user?: User } | User
    const user = 'user' in data && data.user ? data.user : (data as User)
    if (user?.id && epoch === sessionEpoch) {
      await clearDraftsIfUserChanged(user.id)
      await persistLastUserId(user.id)
      set({ user: withPresses(user), isLoggedIn: true, sessionPendingRevalidate: false })
    }
  } catch (error) {
    logWarn(logScope, error)
    const stillHasToken = Boolean(
      await SecureStore.getItemAsync('accessToken').catch(() => null)
    )
    if (epoch !== sessionEpoch) return
    if (stillHasToken) set({ sessionPendingRevalidate: true })
    else set({ user: null, isLoggedIn: false, sessionPendingRevalidate: false })
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoggedIn: false,
  isGuest: false,
  isLoading: true,
  sessionPendingRevalidate: false,
  activeAuthScreen: null,

  setActiveAuthScreen: (screen) => {
    if (get().activeAuthScreen === screen) return
    set({ activeAuthScreen: screen })
  },

  setAuth: async (user, accessToken, refreshToken, opts) => {
    const prevState = get()
    sessionEpoch += 1
    await clearDraftsIfUserChanged(user?.id)
    await SecureStore.setItemAsync('accessToken', accessToken)
    await SecureStore.setItemAsync('refreshToken', refreshToken)
    await persistLastUserId(user?.id)
    try {
      const { resetSessionExpiredNotice } = require('../api/client') as typeof import('../api/client')
      resetSessionExpiredNotice()
    } catch (error) {
      logWarn('authStore:ResetSessionNotice', error)
    }
    try {
      useBlockedStore.getState().clear()
    } catch (error) {
      logWarn('authStore:ClearBlocked', error)
    }
    set({ user, isLoggedIn: true, isGuest: false, sessionPendingRevalidate: false })

    const isSameActiveUser = Boolean(
      prevState.isLoggedIn && prevState.user?.id && prevState.user.id === user?.id
    )
    if (!isSameActiveUser) {
      try {
        useTermsGateStore.getState().reset()
      } catch (error) {
        logWarn('authStore:ResetTermsGate', error)
      }
    }
    if (!opts?.silent && !isSameActiveUser) {
      let pendingSignup = false
      try {
        pendingSignup = Boolean(usePendingVerificationStore.getState().pending)
      } catch {
        pendingSignup = false
      }
      const isRegistration =
        opts?.mode === 'register' ||
        prevState.activeAuthScreen === 'register' ||
        prevState.activeAuthScreen === 'verify-email' ||
        pendingSignup
      toastService.show({
        kind: 'success',
        title: isRegistration ? 'تم إنشاء حسابك' : 'تم تسجيل الدخول',
      })
    }
  },

  setGuest: (isGuest) => {
    set({ isGuest })
  },

  logout: async (options) => {
    sessionEpoch += 1
    try {
      const refreshToken = await SecureStore.getItemAsync('refreshToken')
      if (refreshToken) {
        await authApi.logout(refreshToken).catch(() => {})
      }
    } finally {
      try {
        useTermsGateStore.getState().reset()
      } catch (error) {
        logWarn('authStore:ResetTermsGateOnLogout', error)
      }
      const keepDrafts = Boolean(options?.keepDrafts) && (await recordDraftOwner(get().user?.id))
      await clearAllUserData({ keepDrafts })
      set({ user: null, isLoggedIn: false, isGuest: false, sessionPendingRevalidate: false })
    }
  },

  initialize: async () => {
    try {
      const token = await SecureStore.getItemAsync('accessToken')
      if (!token) return
      const savedUser = await readSessionUser()
      if (!savedUser) {
        await syncSessionUserFromMe(set, 'authStore:InitializeMe')
        return
      }
      set({ user: savedUser, isLoggedIn: true, sessionPendingRevalidate: true })
      void get().revalidateSession()
    } finally {
      set({ isLoading: false })
    }
  },

  revalidateSession: async () => {
    if (!get().sessionPendingRevalidate) return
    if (inFlightRevalidate) return inFlightRevalidate

    inFlightRevalidate = (async () => {
      try {
        const token = await SecureStore.getItemAsync('accessToken')
        if (!token) {
          set({ user: null, isLoggedIn: false, sessionPendingRevalidate: false })
          return
        }
        await syncSessionUserFromMe(set, 'authStore:RevalidateSession')
      } finally {
        inFlightRevalidate = null
      }
    })()

    return inFlightRevalidate
  },

  updateUser: (updates) => {
    const current = get().user
    if (current) set({ user: { ...current, ...updates } })
  },
}))

useAuthStore.subscribe((state, previous) => {
  if (state.user && state.user !== previous.user) void saveSessionUser(state.user)
})
