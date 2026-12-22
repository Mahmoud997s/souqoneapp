import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type {
  OwnerAction,
  OwnerActionId,
  OwnerBusyAction,
} from '../../components/listing-detail/OwnerManageBar'
import type { OperatorDetailViewModel } from '../../types/operatorDetailViewModel.types'
import { equipmentApi } from '../../api/equipment'
import { invalidateOperatorListingQueries } from '../../utils/listing-detail/operatorQueryKeys'
import { useAuthStore } from '../../store/authStore'
import { promptProfilePhoneRequired } from '../../utils/profilePhoneGuard'
import { setOperatorAvailability } from '../../utils/listing-detail/operatorAvailability'
import { OPERATOR_DELETION_REQUEST_CONFIRM, operatorAvailabilityLabel } from '../../constants/operators'

export type { OwnerAction }

export interface UseOperatorOwnerActionsResult {
  actions: OwnerAction[]
  run: (id: OwnerActionId) => Promise<void>
  busy: boolean
  busyAction: OwnerBusyAction
  viewCount: number
}

const CANCEL_DELETE_CONFIRM_TITLE = 'إلغاء طلب الحذف'
const CANCEL_DELETE_CONFIRM_MSG = 'هل تريد إلغاء طلب الحذف وإبقاء إعلان المشغل نشطاً في التطبيق؟'
const CANCEL_DELETE_CONFIRM_LABEL = 'إلغاء طلب الحذف'

export function useOperatorOwnerActions(
  vm: OperatorDetailViewModel | null | undefined
): UseOperatorOwnerActionsResult {
  const queryClient = useQueryClient()
  const [busyAction, setBusyAction] = useState<OwnerBusyAction>(null)
  const pendingRef = useRef<OwnerBusyAction>(null)
  const busy = busyAction !== null
  const user = useAuthStore((s) => s.user)

  const isOwner = Boolean(user?.id && vm?.seller.id && user.id === vm.seller.id)
  const hasPendingDeletion = Boolean(vm?.pendingDeletion)

  const actions = useMemo<OwnerAction[]>(() => {
    if (!vm || !isOwner) return []

    // Base edit action is always available for owner
    const list: OwnerAction[] = [
      {
        id: 'edit',
        label: 'تعديل',
        tone: 'primary',
        icon: 'create-outline',
        requiresConfirm: false,
      },
    ]

    // The owner's availability switch: the label names the status the switch moves to.
    list.push({
      id: 'toggleAvailability',
      label: operatorAvailabilityLabel(!vm.isAvailableForWork),
      tone: 'neutral',
      icon: vm.isAvailableForWork ? 'pause-circle-outline' : 'checkmark-circle-outline',
      requiresConfirm: false,
    })

    if (hasPendingDeletion) {
      // While a deletion request is pending review, owner can cancel it (mapped via 'restore')
      list.push({
        id: 'restore',
        label: 'إلغاء طلب الحذف',
        tone: 'primary',
        icon: 'arrow-undo-outline',
        requiresConfirm: true,
        confirmTitle: CANCEL_DELETE_CONFIRM_TITLE,
        confirmMessage: CANCEL_DELETE_CONFIRM_MSG,
        confirmLabel: CANCEL_DELETE_CONFIRM_LABEL,
      })
    } else {
      // Normal state: owner can submit a deletion request
      list.push({
        id: 'delete',
        label: 'طلب حذف',
        tone: 'danger',
        icon: 'trash-outline',
        requiresConfirm: true,
        confirmTitle: OPERATOR_DELETION_REQUEST_CONFIRM.title,
        confirmMessage: OPERATOR_DELETION_REQUEST_CONFIRM.message,
        confirmLabel: OPERATOR_DELETION_REQUEST_CONFIRM.confirmLabel,
      })
    }

    return list
  }, [vm, isOwner, hasPendingDeletion])

  const run = async (id: OwnerActionId): Promise<void> => {
    if (!vm || !isOwner) {
      throw new Error('غير مصرح لك بتنفيذ هذا الإجراء')
    }

    if (pendingRef.current !== null) return

    pendingRef.current = id
    setBusyAction(id)
    try {
      if (id === 'edit') {
        const user = useAuthStore.getState().user
        if (!user?.phone) {
          promptProfilePhoneRequired()
          return
        }
        return
      }

      if (id === 'toggleAvailability') {
        await setOperatorAvailability(queryClient, vm.id, !vm.isAvailableForWork)
        return
      }

      if (id === 'delete') {
        await equipmentApi.deleteOperator(vm.id)
        // Refetch/invalidate detail to show the pending deletion request banner
        await invalidateOperatorListingQueries(queryClient, vm.id)
        return
      }

      if (id === 'restore') {
        if (!vm.pendingDeletion?.id) {
          throw new Error('لا يوجد طلب حذف قيد المراجعة لإلغائه')
        }
        await equipmentApi.cancelOperatorDeletionRequest(vm.pendingDeletion.id)
        // Refetch/invalidate detail to clear the pending deletion banner
        await invalidateOperatorListingQueries(queryClient, vm.id)
        return
      }

      throw new Error(`إجراء غير معروف: ${id}`)
    } finally {
      pendingRef.current = null
      setBusyAction(null)
    }
  }

  return {
    actions,
    run,
    busy,
    busyAction,
    viewCount: vm?.viewCount ?? 0,
  }
}
