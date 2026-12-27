import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Crypto from 'expo-crypto'

/** Named by the home, which made it first. A new name would give every phone a new id. */
const STORAGE_KEY = 'souqone.home.deviceId'
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

let cached: string | null = null
let pending: Promise<string | null> | null = null

/**
 * Anonymous device id for the X-Device-Id header.
 *
 * A random UUID v4 kept on the phone. It names no person: the server uses it
 * to rate limit guests per phone and to keep a guest's interests until they
 * sign in. If storage fails the request simply goes without it.
 */
export function getDeviceId(): Promise<string | null> {
  if (cached) return Promise.resolve(cached)
  if (!pending) {
    pending = (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY)
        if (stored && UUID_V4.test(stored)) {
          cached = stored.toLowerCase()
          return cached
        }
        const fresh = Crypto.randomUUID().toLowerCase()
        await AsyncStorage.setItem(STORAGE_KEY, fresh)
        cached = fresh
        return cached
      } catch {
        return null
      } finally {
        pending = null
      }
    })()
  }
  return pending
}

/** The X-Device-Id header, or none when there is no id. */
export async function deviceIdHeaders(): Promise<Record<string, string>> {
  const id = await getDeviceId()
  return id ? { 'X-Device-Id': id } : {}
}

/** @internal */
export function __resetDeviceIdForTests(): void {
  cached = null
  pending = null
}
