import { listingsApi } from '../../api/listings'
import type { CarDetailApi } from '../../types/carDetailApi.types'
import { mapCarDetail } from '../../utils/listing-detail/mapCarDetail'
import { useDetailRead, type DetailSource } from './useDetailRead'

const load: DetailSource<CarDetailApi, unknown>['load'] = async (id, request) =>
  (await listingsApi.getById(id, request)).data as unknown as CarDetailApi

export function useCarDetail(id: string | undefined | null) {
  return useDetailRead(id, { queryKey: ['listing', id], load, map: mapCarDetail })
}
