import { listingsApi } from '../../../api/listings'
import type { CarDetailApi } from '../../../types/carDetailApi.types'
import { mapCarDetail } from './mappers/mapCarDetail'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<CarDetailApi> = async (id, request) =>
  (await listingsApi.getById<CarDetailApi>(id, request)).data

export function useCarDetail(id: string | undefined | null) {
  return useDetailRead(id, { queryKey: ['listing', id], load, map: mapCarDetail })
}
