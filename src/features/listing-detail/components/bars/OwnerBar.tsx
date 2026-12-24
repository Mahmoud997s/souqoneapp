import React from 'react'
import type { OwnerAction, OwnerActionId, OwnerBusyAction } from '../../../../types/ownerActions.types'
import { BarButton, BottomBar, type BarButtonProps } from './BottomBar'

export interface OwnerBarProps {
  actions: readonly OwnerAction[]
  busyAction: OwnerBusyAction
  onAction: (id: OwnerActionId) => void
  /** Null when there is no other status to choose. */
  onManageStatus: (() => void) | null
  /** Given on an ad the admins hid, in place of its states. */
  onSupport: (() => void) | null
}

const LOOK_OF = { primary: 'main', neutral: 'soft', danger: 'danger' } as const satisfies Record<
  OwnerAction['tone'],
  BarButtonProps['look']
>

/** The owner's buttons, delete last. The changes of a listing's status stand behind one button. */
export function OwnerBar({ actions, busyAction, onAction, onManageStatus, onSupport }: OwnerBarProps) {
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
      isIconOnly={action.id === 'delete'}
      onPress={() => onAction(action.id)}
    />
  )

  return (
    <BottomBar testID="detail-owner-bar">
      {actions.filter(({ id }) => id !== 'delete').map(button)}
      {onManageStatus ? (
        <BarButton
          testID="btn-owner-manage-status"
          label="إدارة الحالة"
          icon="options-outline"
          look="soft"
          isBusy={busyAction !== null && busyAction !== 'edit' && busyAction !== 'delete'}
          isDisabled={isDisabled}
          onPress={onManageStatus}
        />
      ) : null}
      {onSupport ? (
        <BarButton testID="btn-owner-support" label="الدعم الفني" icon="headset-outline" look="soft" onPress={onSupport} />
      ) : null}
      {actions.filter(({ id }) => id === 'delete').map(button)}
    </BottomBar>
  )
}
