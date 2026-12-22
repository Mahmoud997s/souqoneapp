import type { BusDetailViewModel } from '../../types/busDetailViewModel.types'
import {
  useListingOwnerStatusActions,
  type UseListingOwnerStatusActionsResult,
} from './useListingOwnerStatusActions'

export interface UseBusOwnerActionsResult extends UseListingOwnerStatusActionsResult {
  viewCount: number
}

/**
 * useBusOwnerActions
 *
 * The bus detail owner actions, from the shared status matrix (buildBusOwnerActions):
 *
 * | Status    | dealType / hasContract             | Available actions                     |
 * |-----------|------------------------------------|---------------------------------------|
 * | ACTIVE    | SALE (with/without contract)       | edit · markSold · archive · delete    |
 * | ACTIVE    | RENTAL                             | edit · markRented · pause · delete    |
 * | ARCHIVED  | any                                | edit · restore · delete               |
 * | DRAFT     | any                                | edit · submit · delete                |
 * | RENTED    | any                                | edit · restore · delete               |
 * | SOLD      | any                                | delete only                           |
 * | SUSPENDED | any                                | delete only                           |
 */
export function useBusOwnerActions(vm: BusDetailViewModel | null | undefined): UseBusOwnerActionsResult {
  return { ...useListingOwnerStatusActions('bus', vm), viewCount: vm?.viewCount ?? 0 }
}
