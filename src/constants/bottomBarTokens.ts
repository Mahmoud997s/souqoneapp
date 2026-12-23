import { Platform } from 'react-native'
import { Shadows } from './shadows'
import { Spacing } from './spacing'

const BLUR_INTENSITY_IOS = 65
const BLUR_INTENSITY_ANDROID = 45

export const CHAT_INPUT_PADDING_TOP = 10
export const CHAT_INPUT_PADDING_BOTTOM = 10
export const CHAT_INPUT_MIN_HEIGHT = 44
export const CHAT_INPUT_MARGIN_BOTTOM = 8
/** Minimum height of `ChatInput` bar above `insetsBottom` (`src/components/chat/ChatInput.tsx`). */
export const CHAT_INPUT_BAR_HEIGHT =
  CHAT_INPUT_PADDING_TOP +
  CHAT_INPUT_MIN_HEIGHT +
  CHAT_INPUT_MARGIN_BOTTOM +
  CHAT_INPUT_PADDING_BOTTOM

/** The contact bar under a listing (`ContactActions`), above the safe area. */
export const CONTACT_ACTIONS_BAR_HEIGHT = 64.4
/** The owner's bar in the same place (`OwnerManageBar`). */
export const OWNER_MANAGE_BAR_HEIGHT = 60.4

export const WIZARD_FOOTER_PADDING_VERTICAL = Spacing.space2 + 2
/** `AppButton` at `size="sm"`. */
const WIZARD_FOOTER_BUTTON_HEIGHT = 38
const WIZARD_FOOTER_BOTTOM_LIFT = Spacing.space3
/** Content height above `paddingBottom` for the floating `WizardStickyFooter`. */
export const WIZARD_STICKY_FOOTER_CONTENT_HEIGHT =
  WIZARD_FOOTER_PADDING_VERTICAL * 2 + WIZARD_FOOTER_BUTTON_HEIGHT + WIZARD_FOOTER_BOTTOM_LIFT

/** The glass face shared by the bars stuck to a screen's bottom and by the glass surfaces around the app. */
export const BottomBarTokens = {
  // ── Glass Background Layers ──
  blurIntensity: Platform.OS === 'ios' ? BLUR_INTENSITY_IOS : BLUR_INTENSITY_ANDROID,
  blurTint: 'light' as const,
  blurMethod: 'dimezisBlurView' as const,

  // Translucent white literals strictly itemized per report 409 & 415 (D-176b)
  whiteWashBg: 'rgba(255, 255, 255, 0.78)',
  lightWashOpacity: 0.08,
  stickyCardWashBg: 'rgba(255, 255, 255, 0.80)',
  borderColor: 'rgba(255, 255, 255, 0.60)',
  borderWidth: 1,

  // ── Outer Elevation Shadow ──
  shadow: Shadows.glassBar,
} as const
