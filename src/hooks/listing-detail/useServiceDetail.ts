import { useCallback } from 'react'
import { servicesApi } from '../../api/services'
import type { ServiceDetailResponse } from '../../types/serviceDetailResponse.types'
import { mapServiceDetailViewModel } from '../../utils/listing-detail/mapServiceDetail'
import { serviceQueryKeys } from '../../utils/listing-detail/serviceQueryKeys'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<ServiceDetailResponse> = async (id, request) =>
  (await servicesApi.getById(id, request)).data

export function useServiceDetail(id: string | undefined | null, options?: { now?: Date }) {
  const now = options?.now
  const map = useCallback((raw: ServiceDetailResponse) => mapServiceDetailViewModel(raw, now), [now])
  return useDetailRead(id, { queryKey: serviceQueryKeys.detail(id ?? ''), load, map })
}
