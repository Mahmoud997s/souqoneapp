import React from 'react'
import { toastService } from '../../../../store/toastStore'
import type { OwnerAction, OwnerActionId, OwnerBusyAction } from '../../../../types/ownerActions.types'
import { BarButton, BottomBar, type BarButtonProps } from './BottomBar'

export interface OwnerBarProps {
  actions: readonly OwnerAction[]
  busyAction: OwnerBusyAction
  onAction: (id: OwnerActionId) => void
}

const LOOK_OF = { primary: 'main', neutral: 'soft', danger: 'danger' } as const satisfies Record<
  OwnerAction['tone'],
  BarButtonProps['look']
>

const isStatus = ({ id }: OwnerAction) => id !== 'edit' && id !== 'delete'

/** The owner's buttons: edit, the changes of status behind one button, delete. */
export function OwnerBar({ actions, busyAction, onAction }: OwnerBarProps) {
  const statuses = actions.filter(isStatus)
  const isDisabled = Boolean(busyAction)

  const button = (action: OwnerAction) => (
    <BarButton
      key={action.id}
      testID={`btn-owner-${action.id}`}
      label={action.label}
      icon={action.icon}
      look={LOOK_OF[action.tone]}
      isBusy={busyAction === action.id}
      isDisabled={isDisabled}
      onPress={() => onAction(action.id)}
    />
  )

  const chooseStatus = () =>
    toastService.showActionSheet({
      title: 'إدارة حالة الإعلان',
      options: statuses.map((action) => ({ text: action.label, icon: action.icon, onPress: () => onAction(action.id) })),
    })

  return (
    <BottomBar testID="detail-owner-bar">
      {actions.filter(({ id }) => id === 'edit').map(button)}
      {statuses.length > 0 ? (
        <BarButton
          testID="btn-owner-manage-status"
          label="إدارة الحالة"
          icon="options-outline"
          look="soft"
          isBusy={statuses.some(({ id }) => id === busyAction)}
          isDisabled={isDisabled}
          onPress={chooseStatus}
        />
      ) : null}
      {actions.filter(({ id }) => id === 'delete').map(button)}
    </BottomBar>
  )
}
