import { useCallback } from 'react'
import { partsApi } from '../../api/parts'
import { useAuthStore } from '../../store/authStore'
import type { Part } from '../../types/listing.types'
import { mapPartDetailViewModel } from '../../utils/listing-detail/mapPartDetail'
import { partQueryKeys } from '../../utils/listing-detail/partQueryKeys'
import { useMakesCatalog } from '../useMakesCatalog'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<Part> = async (id, request) => (await partsApi.getById(id, request)).data

export function usePartDetail(id: string | undefined | null, options?: { now?: Date }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const makesCatalog = useMakesCatalog()
  const now = options?.now
  const map = useCallback((raw: Part) => mapPartDetailViewModel(raw, { now, makesCatalog }), [now, makesCatalog])
  return useDetailRead(id, { queryKey: partQueryKeys.detail(id ?? '', Boolean(isLoggedIn)), load, map })
}
