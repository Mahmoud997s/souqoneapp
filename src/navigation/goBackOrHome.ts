import { router } from 'expo-router'

/** The page before this one, or the home when a link opened this page first. */
export function goBackOrHome(): void {
  if (router.canGoBack()) router.back()
  else router.replace('/(tabs)')
}
