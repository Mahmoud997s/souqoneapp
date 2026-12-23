import {
  useDetailRefresh,
} from './listing-detail/useDetailRefresh'

/**
 * usePullToRefresh
 *
 * Neutral alias for `useDetailRefresh` suitable for list screens (e.g. favorites, search)
 * and detail screens alike, preserving the exact same lifecycle, deduplication,
 * and safe unmount logic.
 */
export const usePullToRefresh = useDetailRefresh
export { useDetailRefresh }
