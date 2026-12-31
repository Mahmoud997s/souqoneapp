import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import { disconnectSocket } from './socket'
import { usersApi } from '../api/users'
import { queryClient } from '../api/queryClient'
import { useEquipmentWizardStore } from '../store/equipmentWizardStore'
import { useOperatorWizardStore } from '../store/operatorWizardStore'
import { useBusWizardStore } from '../store/busWizardStore'
import { usePinStore } from '../store/pinStore'
import { useChatMessagesStore } from '../store/chatMessagesStore'
import { useCarWizardStore } from '../store/carWizardStore'
import { usePartWizardStore } from '../store/partWizardStore'
import { useServiceWizardStore } from '../store/serviceWizardStore'
import { useSearchHistoryStore } from '../store/searchHistoryStore'
import { logWarn, logError } from '../utils/safeLog'
import { forgetSessionUser } from './sessionUserCache'
import { clearAllNotificationPrefs } from '../utils/notificationPrefsStorage'
import { clearAllProfileCounts } from '../utils/profileCountsStorage'
import { clearFeedEvents } from '../features/home/events/feedEventsQueue'
import { useHomeLocationStore } from '../features/home/location/homeLocationStore'
import { forgetAllHomeFeedSnapshots } from '../features/home/utils/homeFeedSnapshot'

const DRAFT_KEYS = [
  'part-wizard-draft',
  'service-wizard-draft',
  'car-wizard-storage',
  'bus-wizard-storage',
  'souqone_equipment_wizard_draft',
  'souqone_operator_wizard_draft',
  'post-draft-storage',
] as const

const HISTORY_KEYS = ['pinned-chat-storage', 'chat-messages-storage'] as const

/** The stores that can hold a draft aside while an ad is edited. */
const EDITABLE_DRAFT_STORES: ReadonlyArray<{ setState: (partial: { asideDraft: null }) => void }> = [
  useCarWizardStore,
  useBusWizardStore,
  useEquipmentWizardStore,
  usePartWizardStore,
  useServiceWizardStore,
]

function draftResets(): Array<() => unknown> {
  // The waiting draft goes first: a reset during an edit would otherwise bring it back.
  EDITABLE_DRAFT_STORES.forEach((store) => store.setState({ asideDraft: null }))
  return [
    () => useEquipmentWizardStore.getState().resetDraft?.(),
    () => useOperatorWizardStore.getState().resetDraft?.(),
    () => useBusWizardStore.getState().reset?.(),
    () => useCarWizardStore.getState().resetForm?.(),
    () => usePartWizardStore.getState().reset?.(),
    () => useServiceWizardStore.getState().reset?.(),
  ]
}

export interface ClearUserDataOptions {
  /** The session ran out, the person did not sign out: the half written ads stay for them. */
  keepDrafts?: boolean
}

/**
 * Clears all local user drafts, chat caches, search history, and React Query cache
 * without deleting SecureStore auth tokens or unregistering push tokens.
 * Safe to call both during full logout and on cross-account login switch.
 */
export const clearLocalUserDraftsAndHistory = async ({ keepDrafts = false }: ClearUserDataOptions = {}): Promise<void> => {
  // 1. Reset all persisted Zustand stores safely
  const storeResetTasks: Array<() => unknown> = [
    ...(keepDrafts ? [] : draftResets()),
    () => usePinStore.getState().reset?.(),
    () => useChatMessagesStore.getState().reset?.(),
    () => useSearchHistoryStore.getState().clear(),
  ]
  const resetResults = await Promise.allSettled(
    storeResetTasks.map((runReset) => Promise.resolve().then(runReset))
  )

  for (const result of resetResults) {
    if (result.status === 'rejected') {
      logWarn('clearUserData:ResetStore', result.reason)
    }
  }

  // 2. Directly wipe AsyncStorage keys to prevent zustand/persist async race on rapid account switch
  try {
    await AsyncStorage.multiRemove([...(keepDrafts ? [] : DRAFT_KEYS), ...HISTORY_KEYS])
  } catch (error) {
    logWarn('clearUserData:ClearAsyncStorage', error)
  }

  // 2b. Wipe per-account notification prefs & profile counts so switching accounts never leaks previous user's data
  try {
    await clearAllNotificationPrefs()
  } catch (error) {
    logWarn('clearUserData:ClearNotificationPrefs', error)
  }
  try {
    await clearAllProfileCounts()
  } catch (error) {
    logWarn('clearUserData:ClearProfileCounts', error)
  }
  const homeResults = await Promise.allSettled([
    forgetAllHomeFeedSnapshots(),
    useHomeLocationStore.getState().forgetChoice(),
    clearFeedEvents(),
  ])
  for (const result of homeResults) {
    if (result.status === 'rejected') logWarn('clearUserData:ClearHome', result.reason)
  }

  // 3. Clear React Query Cache
  try {
    if (queryClient) {
      queryClient.clear()
    }
  } catch (error) {
    logWarn('clearUserData:ClearQueryCache', error)
  }
}

export const clearAllUserData = async (options: ClearUserDataOptions = {}) => {
  // 1. Unregister Push Token from Backend (best effort, fail silently)
  try {
    const token = await SecureStore.getItemAsync('accessToken')
    if (token) {
      await usersApi.unregisterPushToken().catch(() => {})
    }
  } catch (error) {
    logWarn('clearUserData:PushToken', error)
  }

  // 2. Clear Local Tokens (MUST SUCCEED)
  try {
    await SecureStore.deleteItemAsync('accessToken')
    await SecureStore.deleteItemAsync('refreshToken')
  } catch (error) {
    logError('clearUserData:DeleteTokens', error)
  }
  await forgetSessionUser()

  // 3. Disconnect Socket
  try {
    disconnectSocket()
  } catch (error) {
    logWarn('clearUserData:DisconnectSocket', error)
  }

  // 4. Clear all local user drafts, search history, and query cache
  await clearLocalUserDraftsAndHistory(options)
}
