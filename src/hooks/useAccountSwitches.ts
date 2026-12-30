import { useContext } from 'react'
import { QueryClientContext } from '@tanstack/react-query'
import { queryClient as appQueryClient } from '../api/queryClient'
import { usersApi } from '../api/users'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import { logWarn } from '../utils/safeLog'
import type { User } from '../types/auth.types'

export type AccountSwitch =
  | 'showPhoneOnProfile'
  | 'showWhatsappOnProfile'
  | 'pushMessagesEnabled'
  | 'pushListingsEnabled'

/** What each switch is until the server says otherwise. */
const DEFAULTS: Record<AccountSwitch, boolean> = {
  showPhoneOnProfile: false,
  showWhatsappOnProfile: false,
  pushMessagesEnabled: true,
  pushListingsEnabled: true,
}

const VISIBILITY_FAILED = 'تعذر تحديث إعدادات الظهور، حاول مرة أخرى'
const NOTIFICATIONS_FAILED = 'تعذر حفظ تفضيلات الإشعارات، حاول مرة أخرى'
const FAILED: Record<AccountSwitch, string> = {
  showPhoneOnProfile: VISIBILITY_FAILED,
  showWhatsappOnProfile: VISIBILITY_FAILED,
  pushMessagesEnabled: NOTIFICATIONS_FAILED,
  pushListingsEnabled: NOTIFICATIONS_FAILED,
}

/** The account's on and off choices, kept by the server. A press shows at once and is taken back if saving fails. */
export function useAccountSwitches() {
  const { user, updateUser } = useAuthStore()
  const queryClient = useContext(QueryClientContext) ?? appQueryClient

  const isOn = (field: AccountSwitch): boolean => Boolean((user as Partial<Record<AccountSwitch, boolean>> | null)?.[field] ?? DEFAULTS[field])

  const set = async (field: AccountSwitch, value: boolean) => {
    if (!user) return
    const previous = isOn(field)
    updateUser({ [field]: value } as Partial<User>)
    try {
      await usersApi.updateProfile({ [field]: value } as Partial<User>)
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      toastService.show({ kind: 'success', title: 'تم الحفظ', dedupeKey: 'settings-save' })
    } catch (error) {
      logWarn('AccountSwitches:Save', error)
      updateUser({ [field]: previous } as Partial<User>)
      toastService.show({ kind: 'error', title: FAILED[field] })
    }
  }

  return { isOn, set }
}
