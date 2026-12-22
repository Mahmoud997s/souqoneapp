import type { OwnerAction } from '../../components/listing-detail/OwnerManageBar'
import { toastService } from '../../store/toastStore'
import { resolveOwnerActionSuccessToastTitle } from '../listing-detail/ownerActionToast'
import { showOwnerStatusError } from './ownerStatusErrors'

export interface OwnerActionRun {
  action: OwnerAction
  /** Sends the action (status change or delete) to the server. */
  run: () => Promise<void>
  /** After a delete: leave the screen. */
  onDeleted: () => void
  /** After a status change: reload the listing so the screen shows its new status. */
  onStatusChanged: () => Promise<unknown>
  /** A restore refused for missing photos: open the edit flow on the photos step. */
  onAddImages: () => void
}

/**
 * The detail screens' owner action flow: asks for confirmation when the action needs it, runs
 * it, then shows the success toast or the shared status error.
 */
export function confirmAndRunOwnerAction({
  action,
  run,
  onDeleted,
  onStatusChanged,
  onAddImages,
}: OwnerActionRun): void {
  const execute = async () => {
    try {
      await run()
      if (action.id === 'delete') {
        toastService.show({ kind: 'success', title: resolveOwnerActionSuccessToastTitle('delete') })
        onDeleted()
        return
      }
      await onStatusChanged()
      toastService.show({ kind: 'success', title: resolveOwnerActionSuccessToastTitle(action.id) })
    } catch (err: unknown) {
      showOwnerStatusError(err, { onAddImages })
    }
  }

  if (!action.requiresConfirm) {
    void execute()
    return
  }
  toastService.confirm({
    title: action.confirmTitle ?? 'تأكيد الإجراء',
    message: action.confirmMessage ?? 'هل أنت متأكد من تنفيذ هذا الإجراء؟',
    intent: action.tone === 'danger' ? 'danger' : 'primary',
    confirmLabel: action.confirmLabel ?? 'تأكيد',
    cancelLabel: 'إلغاء',
    onConfirm: execute,
  })
}
