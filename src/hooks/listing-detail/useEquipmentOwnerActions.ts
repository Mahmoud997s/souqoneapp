import type { EquipmentDetailViewModel } from '../../types/equipmentDetailViewModel.types'
import {
  useListingOwnerStatusActions,
  type UseListingOwnerStatusActionsResult,
} from './useListingOwnerStatusActions'

export interface UseEquipmentOwnerActionsResult extends UseListingOwnerStatusActionsResult {
  viewCount: number
}

/** The equipment detail owner actions, from the shared status matrix (buildEquipmentOwnerActions). */
export function useEquipmentOwnerActions(vm: EquipmentDetailViewModel | null | undefined): UseEquipmentOwnerActionsResult {
  return { ...useListingOwnerStatusActions('equipment', vm), viewCount: vm?.viewCount ?? 0 }
}
