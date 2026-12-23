import type { OwnerAction } from '../../types/ownerActions.types'
import { toastService } from '../../store/toastStore'

/** Asks the owner before an action that needs it, in the action's own words, then runs it. */
export function confirmOwnerAction(action: OwnerAction, run: () => void | Promise<void>): void {
  if (!action.requiresConfirm) {
    void run()
    return
  }
  toastService.confirm({
    title: action.confirmTitle ?? 'تأكيد الإجراء',
    message: action.confirmMessage ?? 'هل أنت متأكد من تنفيذ هذا الإجراء؟',
    intent: action.tone === 'danger' ? 'danger' : 'primary',
    confirmLabel: action.confirmLabel ?? 'تأكيد',
    cancelLabel: action.cancelLabel ?? 'إلغاء',
    onConfirm: run,
  })
}
