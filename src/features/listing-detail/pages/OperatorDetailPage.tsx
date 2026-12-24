import React, { useMemo } from 'react'
import { useRouter } from 'expo-router'
import { useOperatorDetail } from '../../../hooks/listing-detail/useOperatorDetail'
import { useOperatorOwnerActions } from '../../../hooks/listing-detail/useOperatorOwnerActions'
import { editRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { toastService } from '../../../store/toastStore'
import type { OwnerAction } from '../../../types/ownerActions.types'
import { assertOwnerHasPhoneForEdit } from '../../../utils/assertOwnerHasPhoneForEdit'
import { translateOperatorOwnerError } from '../../../utils/listing-detail/operatorOwnerErrors'
import { confirmOwnerAction } from '../../../utils/listing-status/confirmOwnerAction'
import { operatorActionDoneTitle } from '../../../utils/listing-status/operatorOwnerCommands'
import { DetailScreen } from '../components/DetailScreen'
import { OPERATOR_BROWSE_ROUTE, operatorContent } from '../model/sections/operatorContent'

export function OperatorDetailPage({ id }: { id: string }) {
  const router = useRouter()
  const read = useOperatorDetail(id)
  const { vm, raw } = read
  const viewerId = useAuthStore((s) => s.user?.id)
  const isOwner = viewerId !== undefined && viewerId === vm?.seller.id
  const { actions, busyAction, run } = useOperatorOwnerActions(isOwner ? vm : undefined)
  const content = useMemo(() => (vm && raw ? operatorContent(vm, raw) : null), [vm, raw])

  const send = async (action: OwnerAction) => {
    try {
      await run(action.id)
      const title = operatorActionDoneTitle(action.id)
      if (title) toastService.show({ kind: 'success', title })
    } catch (err) {
      toastService.show({ kind: 'error', title: translateOperatorOwnerError(err) })
    }
  }
  const edit = () => {
    if (assertOwnerHasPhoneForEdit()) router.push(editRoute('OPERATOR_LISTING', id))
  }

  return (
    <DetailScreen
      id={id}
      read={read}
      content={content}
      owner={{ actions, busyAction, run, edit, perform: (action) => confirmOwnerAction(action, () => send(action)) }}
      section="operator"
      browseRoute={OPERATOR_BROWSE_ROUTE}
      browseLabel="تصفح المشغّلين"
    />
  )
}
