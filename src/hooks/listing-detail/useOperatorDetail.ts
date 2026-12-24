import { equipmentApi } from '../../api/equipment'
import { useAuthStore } from '../../store/authStore'
import type { OperatorDetailApi } from '../../types/operatorDetailApi.types'
import { mapOperatorDetail } from '../../utils/listing-detail/mapOperatorDetail'
import { operatorQueryKeys } from '../../utils/listing-detail/operatorQueryKeys'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<OperatorDetailApi> = async (id, request) =>
  (await equipmentApi.getOperatorById(id, request)).data as unknown as OperatorDetailApi

export function useOperatorDetail(id: string | undefined | null) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  return useDetailRead(id, { queryKey: operatorQueryKeys.detail(id ?? '', isLoggedIn), load, map: mapOperatorDetail })
}
