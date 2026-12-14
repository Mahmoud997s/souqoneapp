import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'

/**
 * How a press on the header or the bottom bar should feel:
 * - button: a round header button, the search bar, back, share, the folded bar circle.
 * - tab: moving between tabs (a short selection tick).
 * - primary: the add listing button (a firmer tap).
 */
export type PressFeel = 'button' | 'tab' | 'primary'

function play(feel: PressFeel): Promise<void> {
  if (Platform.OS === 'android') {
    const { AndroidHaptics } = Haptics
    const type =
      feel === 'tab'
        ? AndroidHaptics.Segment_Tick
        : feel === 'primary'
          ? AndroidHaptics.Confirm
          : AndroidHaptics.Virtual_Key
    return Haptics.performAndroidHapticsAsync(type)
  }
  if (feel === 'tab') return Haptics.selectionAsync()
  return Haptics.impactAsync(
    feel === 'primary' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
  )
}

/** Plays the press feel once. Haptics are a nicety: a press never fails or waits for them. */
export function pressHaptic(feel: PressFeel): void {
  try {
    play(feel).catch(() => undefined)
  } catch {
    // No haptics on this device: the press goes on without them.
  }
}

/**
 * Stable `onPressIn` handlers: the feel plays the moment the finger lands, and a
 * memoized button gets the same function on every render.
 */
export const PressHaptics = {
  button: () => pressHaptic('button'),
  tab: () => pressHaptic('tab'),
  primary: () => pressHaptic('primary'),
} as const
