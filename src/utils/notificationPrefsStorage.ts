import { removeStoredKeys } from './removeStoredKeys'

/** Earlier versions kept the notification switches on the phone, one key per account. */
export const NOTIFICATION_PREFS_PREFIX = '@souqone_notification_prefs:'

export function clearAllNotificationPrefs(): Promise<void> {
  return removeStoredKeys(NOTIFICATION_PREFS_PREFIX)
}
