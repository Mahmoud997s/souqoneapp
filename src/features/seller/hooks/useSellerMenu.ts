import { useState } from 'react'
import { router } from 'expo-router'
import { useBlockUserMutation, useUnblockUserMutation } from '../../../hooks/useModeration'
import { loginRoute } from '../../../navigation/listingRoutes'
import { useAuthStore } from '../../../store/authStore'
import { toastService, type ActionSheetOption } from '../../../store/toastStore'
import { BLOCK_CONFIRM_MESSAGE_AR, BLOCK_CONFIRM_TITLE_AR, getBlockErrorMessage } from '../../../utils/moderationErrors'

/** Reporting and blocking a seller. Whether they are blocked is what the server says of them. */
export function useSellerMenu(userId: string, isBlocked: boolean) {
  const isSignedIn = useAuthStore((state) => Boolean(state.user))
  const [isReporting, setIsReporting] = useState(false)
  const blockUser = useBlockUserMutation()
  const unblockUser = useUnblockUserMutation()
  const isBusy = blockUser.isPending || unblockUser.isPending

  const signedInOr = (run: () => void) => () => {
    if (isSignedIn) run()
    else router.push(loginRoute(`/profile/${userId}`))
  }

  const confirmBlock = () => {
    if (isBusy) return
    toastService.confirm({
      title: BLOCK_CONFIRM_TITLE_AR,
      message: BLOCK_CONFIRM_MESSAGE_AR,
      intent: 'danger',
      confirmLabel: 'حظر',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        try {
          await blockUser.mutateAsync(userId)
          toastService.show({ kind: 'success', title: 'تم حظر المستخدم بنجاح' })
          router.back()
        } catch (err: unknown) {
          toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'block') })
        }
      },
    })
  }

  const unblock = async () => {
    if (isBusy) return
    try {
      await unblockUser.mutateAsync(userId)
      toastService.show({ kind: 'success', title: 'تم إلغاء حظر المستخدم' })
    } catch (err: unknown) {
      toastService.show({ kind: 'error', title: getBlockErrorMessage(err, 'unblock') })
    }
  }

  const openMenu = () => {
    const report: ActionSheetOption = {
      text: 'الإبلاغ عن المستخدم',
      icon: 'flag-outline',
      onPress: signedInOr(() => setIsReporting(true)),
      testID: 'profile-report-user-option',
    }
    const block: ActionSheetOption = isBlocked
      ? {
          text: 'إلغاء الحظر',
          icon: 'checkmark-circle-outline',
          onPress: signedInOr(() => void unblock()),
          testID: 'profile-unblock-user-option',
        }
      : {
          text: 'حظر المستخدم',
          icon: 'ban-outline',
          style: 'destructive',
          onPress: signedInOr(confirmBlock),
          testID: 'profile-block-user-option',
        }
    toastService.showActionSheet({ title: 'خيارات الحساب', options: [report, block] })
  }

  return { openMenu, isReporting, closeReport: () => setIsReporting(false) }
}
