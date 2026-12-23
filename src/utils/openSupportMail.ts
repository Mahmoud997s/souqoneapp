import { Linking } from 'react-native'
import { SUPPORT_MAILTO } from '../constants/support'
import { toastService } from '../store/toastStore'

/** A mail to support, in the phone's own mail app. */
export function openSupportMail(): void {
  Linking.openURL(SUPPORT_MAILTO).catch(() => {
    toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق البريد' })
  })
}
