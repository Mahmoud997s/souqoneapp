import { equipmentApi } from '../../api/equipment'
import type { EquipmentQueryContract } from '../../types/contracts/equipmentQuery'
import { EquipmentListing } from '../../types/equipment.types'
import { mapEquipmentToCard } from '../../utils/mappers'
import { PublicProfileApiPage } from './usePublicProfilePagedVertical'
import { usePublicProfilePagedVertical } from './usePublicProfilePagedVertical'

function fetchEquipmentPage(params: EquipmentQueryContract): Promise<PublicProfileApiPage<EquipmentListing>> {
  return equipmentApi.getAll(params).then((response) => response.data)
}

export function usePublicProfileEquipment(userId: string, enabled = true) {
  return usePublicProfilePagedVertical<EquipmentListing, EquipmentQueryContract>({
    userId,
    enabled,
    vertical: 'equipment',
    filters: { userId },
    fetchPage: fetchEquipmentPage,
    mapItem: mapEquipmentToCard,
  })
}
