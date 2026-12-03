import * as Haptics from 'expo-haptics'
import { toastService } from '../store/toastStore'
import {
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
} from './termsAndContentErrors'

function triggerConsentWarningHaptic(): void {
  try {
    Promise.resolve(
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    ).catch(() => {})
  } catch {}
}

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
  triggerConsentWarningHaptic()
}

/**
 * Fires warning toast + warning haptic when the user taps a primary action
 * button before checking the required 18+ age confirmation checkbox.
 * Never throws if native haptics are unavailable or fail.
 */
export function notifyAgeConfirmationRequired(): void {
  toastService.show({
    kind: 'warning',
    title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  })
  triggerConsentWarningHaptic()
}
