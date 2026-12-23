import AsyncStorage from '@react-native-async-storage/async-storage'

/** Deletes everything the phone keeps under keys that start with `prefix`. */
export async function removeStoredKeys(prefix: string): Promise<void> {
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix))
  if (keys.length > 0) await AsyncStorage.multiRemove(keys)
}
