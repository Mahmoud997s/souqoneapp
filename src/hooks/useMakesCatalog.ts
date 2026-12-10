import { useMemo } from 'react'
import { useBrands } from './useCars'
import type { MakeCatalog } from '../utils/partMakes'

const EMPTY: MakeCatalog = []

/**
 * The single source of makes for turning stored ids into names.
 * Returns a stable array (empty while loading or when the request failed);
 * `resolveMakeLabel` / `resolveMakes` still resolve the popular makes without it.
 */
export function useMakesCatalog(): MakeCatalog {
  const { data } = useBrands()
  return useMemo(() => (Array.isArray(data) && data.length > 0 ? data : EMPTY), [data])
}
