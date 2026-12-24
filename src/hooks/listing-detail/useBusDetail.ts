import { useCallback } from 'react'
import { busesApi } from '../../api/buses'
import { useAuthStore } from '../../store/authStore'
import type { BusDetailApi } from '../../types/busDetailApi.types'
import { busQueryKeys } from '../../utils/listing-detail/busQueryKeys'
import { mapBusDetail } from '../../utils/listing-detail/mapBusDetail'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<BusDetailApi> = async (id, request) =>
  (await busesApi.getById(id, request)).data as unknown as BusDetailApi

export function useBusDetail(id: string | undefined | null, options?: { now?: Date }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const now = options?.now
  const map = useCallback(
    (raw: BusDetailApi) => mapBusDetail(raw, { isAuthenticated: Boolean(isLoggedIn), now }),
    [isLoggedIn, now],
  )
  return useDetailRead(id, { queryKey: busQueryKeys.detail(id ?? '', Boolean(isLoggedIn)), load, map })
}
