import { useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OwnerAction, OwnerActionId, OwnerBusyAction } from '../../../types/ownerActions.types'
import type { OperatorDetailViewModel } from '../../../types/operatorDetailViewModel.types'
import { buildOperatorOwnerActions } from '../../../utils/listing-status/ownerActionMatrix'
import { sendOperatorOwnerCommand } from '../../../utils/listing-status/operatorOwnerCommands'

export interface UseOperatorOwnerActionsResult {
  actions: OwnerAction[]
  run: (id: OwnerActionId) => Promise<void>
  busyAction: OwnerBusyAction
}

/** What the owner of an operator profile can do with it. Given nothing for anyone else. */
export function useOperatorOwnerActions(vm: OperatorDetailViewModel | undefined): UseOperatorOwnerActionsResult {
  const queryClient = useQueryClient()
  const [busyAction, setBusyAction] = useState<OwnerBusyAction>(null)
  const pendingRef = useRef<OwnerBusyAction>(null)

  const actions = useMemo<OwnerAction[]>(
    () =>
      vm
        ? buildOperatorOwnerActions({
            isAvailableForWork: vm.isAvailableForWork,
            deletionRequestedAt: vm.pendingDeletion?.requestedAt,
          })
        : [],
    [vm],
  )

  const run = async (id: OwnerActionId): Promise<void> => {
    if (!vm) throw new Error('غير مصرح لك بتنفيذ هذا الإجراء')
    // One command at a time: a second press while the first is being sent does nothing.
    if (pendingRef.current !== null) return
    pendingRef.current = id
    setBusyAction(id)
    try {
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

  return { actions, run, busyAction }
}
