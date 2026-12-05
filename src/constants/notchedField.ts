import { Platform } from 'react-native'

/**
 * Shared geometry tokens for notched-label fields (AppInput notched mode & NotchedPickerField).
 * Keeping these in one module guarantees identical height, inset, and label cut across inputs and pickers.
 */
export const NOTCHED_FIELD_HEIGHT = 50
export const NOTCHED_HORIZONTAL_PADDING = 14
export const NOTCHED_LABEL_TOP_OFFSET = -9

/** Line height used by notched text inputs (multiline on every platform, single-line on Android). */
export const NOTCHED_INPUT_LINE_HEIGHT = 32

/**
 * D-440: a single-line iOS TextInput draws its glyphs at the bottom of an oversized line box,
 * so single-line notched inputs on iOS carry no lineHeight and let UITextField center the text.
 */
export function getNotchedInputLineHeight(
  multiline: boolean,
  os: typeof Platform.OS = Platform.OS
): number | undefined {
  if (!multiline && os === 'ios') return undefined
  return NOTCHED_INPUT_LINE_HEIGHT
}
