import { useContext, useRef } from 'react'
import { QueryClientContext } from '@tanstack/react-query'
import { queryClient as appQueryClient } from '../api/queryClient'
import { usersApi } from '../api/users'
import { useAuthStore } from '../store/authStore'
import { toastService } from '../store/toastStore'
import { logWarn } from '../utils/safeLog'
import { recordPress, type AccountSwitch } from '../utils/switchPresses'
import type { User } from '../types/auth.types'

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
  const saving = useRef(new Set<AccountSwitch>())

  const isOn = (field: AccountSwitch): boolean => user?.[field] ?? DEFAULTS[field]

  const show = (field: AccountSwitch, value: boolean) => {
    recordPress(field, value)
    updateUser({ [field]: value } as Partial<User>)
  }

  const set = async (field: AccountSwitch, value: boolean) => {
    // One save of a switch at a time, so that answers cannot cross each other.
    if (!user || saving.current.has(field)) return
    saving.current.add(field)
    const previous = isOn(field)
    show(field, value)
    try {
      await usersApi.updateProfile({ [field]: value } as Partial<User>)
      // Once more: an answer asked for before the server saved this may have come in meanwhile.
      show(field, value)
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      toastService.show({ kind: 'success', title: 'تم الحفظ', dedupeKey: 'settings-save' })
    } catch (error) {
      logWarn('AccountSwitches:Save', error)
      show(field, previous)
      toastService.show({ kind: 'error', title: FAILED[field] })
    } finally {
      saving.current.delete(field)
    }
  }

  return { isOn, set }
}
