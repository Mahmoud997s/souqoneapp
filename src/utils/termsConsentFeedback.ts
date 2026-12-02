import * as Haptics from 'expo-haptics'
import { toastService } from '../store/toastStore'
import { TERMS_REQUIRED_MESSAGE_AR } from './termsAndContentErrors'

/**
 * Fires warning toast + warning haptic when the user taps a primary action
 * button before checking the required terms consent checkbox.
 * Never throws if native haptics are unavailable or fail.
 */
export function notifyTermsConsentRequired(): void {
  toastService.show({
    kind: 'warning',
    title: TERMS_REQUIRED_MESSAGE_AR,
  })
  try {
    Promise.resolve(
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    ).catch(() => {})
  } catch {}
}
