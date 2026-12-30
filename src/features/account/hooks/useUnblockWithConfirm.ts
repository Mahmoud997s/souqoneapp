import { useCallback, useRef, useState } from 'react'
import { useUnblockUserMutation } from '../../../hooks/useModeration'
import { toastService } from '../../../store/toastStore'
import type { BlockedUserItem } from '../../../types/moderation.types'
import { getBlockErrorMessage } from '../../../utils/moderationErrors'

/** Asks before it unblocks, and unblocks one account at a time. */
export function useUnblockWithConfirm() {
  const [unblockingId, setUnblockingId] = useState<string | null>(null)
  // Read by the ask, so the rows keep one and the same press while another row works.
  const isBusy = useRef(false)
  const { mutateAsync } = useUnblockUserMutation()

  const askToUnblock = useCallback(
    (user: BlockedUserItem) => {
      if (isBusy.current) return
      toastService.confirm({
        title: 'إلغاء حظر هذا المستخدم؟',
        message: `هل تريد إلغاء حظر «${user.displayName}»؟ سيتمكن من مراسلتك وتقييمك وستعود إعلاناته للظهور في القوائم.`,
        intent: 'primary',
        confirmLabel: 'إلغاء الحظر',
        cancelLabel: 'إلغاء',
        onConfirm: async () => {
          if (isBusy.current) return
          isBusy.current = true
          setUnblockingId(user.id)
          try {
            await mutateAsync(user.id)
            toastService.show({ kind: 'success', title: 'تم إلغاء الحظر بنجاح' })
          } catch (err: unknown) {
            toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'unblock') })
          } finally {
            isBusy.current = false
            setUnblockingId(null)
          }
        },
      })
    },
    [mutateAsync],
  )

  return { unblockingId, askToUnblock }
}
