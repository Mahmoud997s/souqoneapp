import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OwnerAction, OwnerActionId, OwnerBusyAction } from '../../types/ownerActions.types'
import type { OperatorDetailViewModel } from '../../types/operatorDetailViewModel.types'
import { useAuthStore } from '../../store/authStore'
import { promptProfilePhoneRequired } from '../../utils/profilePhoneGuard'
import { buildOperatorOwnerActions } from '../../utils/listing-detail/ownerActionMatrix'
import { sendOperatorOwnerCommand } from '../../utils/listing-status/operatorOwnerCommands'

export type { OwnerAction }

export interface UseOperatorOwnerActionsResult {
  actions: OwnerAction[]
  run: (id: OwnerActionId) => Promise<void>
  busy: boolean
  busyAction: OwnerBusyAction
  viewCount: number
}

export function useOperatorOwnerActions(
  vm: OperatorDetailViewModel | null | undefined
): UseOperatorOwnerActionsResult {
  const queryClient = useQueryClient()
  const [busyAction, setBusyAction] = useState<OwnerBusyAction>(null)
  const pendingRef = useRef<OwnerBusyAction>(null)
  const busy = busyAction !== null
  const user = useAuthStore((s) => s.user)

  const isOwner = Boolean(user?.id && vm?.seller.id && user.id === vm.seller.id)

  const actions = useMemo<OwnerAction[]>(
    () =>
      vm && isOwner
        ? buildOperatorOwnerActions({
            isAvailableForWork: vm.isAvailableForWork,
            deletionRequestedAt: vm.pendingDeletion?.requestedAt,
          })
        : [],
    [vm, isOwner]
  )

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

      await sendOperatorOwnerCommand(queryClient, {
        id: vm.id,
        actionId: id,
        isAvailableForWork: vm.isAvailableForWork,
        deletionRequestId: vm.pendingDeletion?.id,
      })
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
