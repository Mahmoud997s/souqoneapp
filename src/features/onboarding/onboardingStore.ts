import AsyncStorage from '@react-native-async-storage/async-storage'
import { logWarn } from '../../utils/safeLog'

/** Belongs to the phone, not to an account: signing out keeps it. */
const ONBOARDING_SEEN_KEY = '@souqone_onboarding_seen'

/** A phone that cannot be read shows the introduction again. */
export async function readOnboardingSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_SEEN_KEY)) !== null
  } catch (error) {
    logWarn('onboarding:ReadSeen', error)
    return false
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, '1')
  } catch (error) {
    logWarn('onboarding:MarkSeen', error)
  }
}
