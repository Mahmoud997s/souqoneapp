import { useCallback } from 'react'
import { servicesApi } from '../../api/services'
import type { ServiceDetailResponse } from '../../types/serviceDetailResponse.types'
import { mapServiceDetailViewModel } from '../../utils/listing-detail/mapServiceDetail'
import { useDetailRead, type DetailSource } from './useDetailRead'

const load: DetailSource<ServiceDetailResponse, unknown>['load'] = async (id, request) =>
  (await servicesApi.getById(id, request)).data

export function useServiceDetail(id: string | undefined | null, options?: { now?: Date }) {
  const now = options?.now
  const map = useCallback((raw: ServiceDetailResponse) => mapServiceDetailViewModel(raw, now), [now])
  return useDetailRead(id, { queryKey: ['service', id], load, map })
}
