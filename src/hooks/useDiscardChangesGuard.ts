import { useCallback, useRef } from 'react'
import { usePreventRemove } from 'expo-router'
import { toastService } from '../store/toastStore'

/**
 * Asks before a form with unsaved changes is left. One guard covers the header button,
 * the iOS swipe and the Android back button, since all three remove the screen.
 */
export function useDiscardChangesGuard(hasUnsavedChanges: boolean) {
  const isLeaveAllowedRef = useRef(false)
  const isAskingRef = useRef(false)

  const disablePrevention = usePreventRemove(hasUnsavedChanges, ({ repeat }) => {
    if (!hasUnsavedChanges || isLeaveAllowedRef.current) {
      repeat()
      return
    }

    if (isAskingRef.current) return
    isAskingRef.current = true

    toastService.confirm({
      title: 'تغييرات غير محفوظة',
      message: 'لديك تعديلات لم يتم حفظها بعد، هل تريد تجاهل التغييرات والخروج؟',
      intent: 'danger',
      confirmLabel: 'تجاهل والخروج',
      cancelLabel: 'متابعة التعديل',
      onCancel: () => {
        isAskingRef.current = false
      },
      onConfirm: () => {
        isAskingRef.current = false
        disablePrevention()
        repeat()
      },
    })
  })

  /** For a save that succeeded: the next leave goes through without asking. */
  const allowLeave = useCallback(() => {
    isLeaveAllowedRef.current = true
  }, [])

  return { allowLeave }
}
