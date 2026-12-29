import { useCallback } from 'react'
import { router } from 'expo-router'
import { useAuthStore } from '../../../store/authStore'

/** Into the app without an account. */
export function useContinueAsGuest(): () => void {
  const setGuest = useAuthStore((state) => state.setGuest)
  return useCallback(() => {
    setGuest(true)
    router.replace('/(tabs)')
  }, [setGuest])
}
