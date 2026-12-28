import AsyncStorage from '@react-native-async-storage/async-storage'
import type { User } from '../types/auth.types'
import { logWarn } from '../utils/safeLog'

const SESSION_USER_KEY = '@souqone_session_user'

/** The account as the server last described it, so the app can open signed in before it answers again. */
export async function readSessionUser(): Promise<User | null> {
  try {
    const saved = await AsyncStorage.getItem(SESSION_USER_KEY)
    const user: User | null = saved ? JSON.parse(saved) : null
    return user?.id ? user : null
  } catch (error) {
    logWarn('sessionUserCache:Read', error)
    return null
  }
}

export async function saveSessionUser(user: User): Promise<void> {
  try {
    await AsyncStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
  } catch (error) {
    logWarn('sessionUserCache:Save', error)
  }
}

export async function forgetSessionUser(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_USER_KEY)
  } catch (error) {
    logWarn('sessionUserCache:Forget', error)
  }
}
