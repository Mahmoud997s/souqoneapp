import { useReducedMotion } from 'react-native-reanimated'

/**
 * Safe wrapper around Reanimated's useReducedMotion hook: false in Jest environments where
 * react-native-reanimated/mock does not provide it.
 */
export function useAppReducedMotion(): boolean {
  return Boolean(useReducedMotion())
}
