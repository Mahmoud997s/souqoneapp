import { useCallback } from 'react'
import { equipmentApi } from '../../api/equipment'
import { useAuthStore } from '../../store/authStore'
import type { EquipmentDetailApi } from '../../types/equipmentDetailApi.types'
import { equipmentQueryKeys } from '../../utils/listing-detail/equipmentQueryKeys'
import { mapEquipmentDetail } from '../../utils/listing-detail/mapEquipmentDetail'
import { useDetailRead, type DetailSource } from './useDetailRead'

const load: DetailSource<EquipmentDetailApi, unknown>['load'] = async (id, request) =>
  (await equipmentApi.getById(id, request)).data as unknown as EquipmentDetailApi

export function useEquipmentDetail(id: string | undefined | null, options?: { now?: Date }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn)
  const now = options?.now
  const map = useCallback((raw: EquipmentDetailApi) => mapEquipmentDetail(raw, { now }), [now])
  return useDetailRead(id, { queryKey: equipmentQueryKeys.detail(id ?? '', Boolean(isLoggedIn)), load, map })
}
