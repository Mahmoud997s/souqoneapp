import { useCallback } from 'react'
import { equipmentApi } from '../../../api/equipment'
import { useAuthStore } from '../../../store/authStore'
import type { EquipmentDetailApi } from '../../../types/equipmentDetailApi.types'
import { equipmentQueryKeys } from '../../../utils/query-keys/equipmentQueryKeys'
import { mapEquipmentDetail } from './mappers/mapEquipmentDetail'
import { useDetailRead, type DetailLoad } from './useDetailRead'

const load: DetailLoad<EquipmentDetailApi> = async (id, request) =>
  (await equipmentApi.getById<EquipmentDetailApi>(id, request)).data

export function useEquipmentDetail(id: string | undefined | null, options?: { now?: Date }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const now = options?.now
  const map = useCallback((raw: EquipmentDetailApi) => mapEquipmentDetail(raw, { now }), [now])
  return useDetailRead(id, { queryKey: equipmentQueryKeys.detail(id ?? '', Boolean(isLoggedIn)), load, map })
}
