import type { QueryClient } from '@tanstack/react-query'
import { equipmentApi } from '../../api/equipment'
import type { OwnerActionId } from '../../types/ownerActions.types'
import { setOperatorAvailability } from '../listing-detail/operatorAvailability'
import { invalidateOperatorListingQueries } from '../listing-detail/operatorQueryKeys'

export interface OperatorOwnerCommand {
  id: string
  actionId: OwnerActionId
  isAvailableForWork: boolean | undefined
  /** The request waiting for the admins, if there is one. */
  deletionRequestId: string | undefined
}

/** Sends one owner action on an operator, then refreshes every list and page that shows them. */
export async function sendOperatorOwnerCommand(
  queryClient: QueryClient,
  { id, actionId, isAvailableForWork, deletionRequestId }: OperatorOwnerCommand,
): Promise<void> {
  switch (actionId) {
    case 'toggleAvailability':
      return setOperatorAvailability(queryClient, id, !isAvailableForWork)
    case 'delete':
      await equipmentApi.deleteOperator(id)
      break
    case 'cancelDeletion':
      if (!deletionRequestId) throw new Error('لا يوجد طلب حذف قيد المراجعة لإلغائه')
      await equipmentApi.cancelOperatorDeletionRequest(deletionRequestId)
      break
    default:
      throw new Error(`Owner action "${actionId}" is not an operator's`)
  }
  await invalidateOperatorListingQueries(queryClient, id)
}

const DONE_TITLES: Partial<Record<OwnerActionId, string>> = {
  delete: 'تم إرسال طلب الحذف',
  cancelDeletion: 'تم إلغاء طلب الحذف',
}

/** What to tell the owner when it is done. The availability switch says it by itself, on the card and the page. */
export const operatorActionDoneTitle = (actionId: OwnerActionId): string | undefined => DONE_TITLES[actionId]
