import type { HomeFeedLocation } from '../api/homeFeedTypes'
import type { HomeLocationChoice } from './homeLocationStore'

/** Shown in the header pill when the home has no place (plan D15). */
export const HOME_LOCATION_EMPTY_LABEL = 'حدد موقعك'

export interface HomeLocationLabel {
  text: string
  /** No place: the pill is drawn with its dashed, empty look. */
  empty: boolean
}

/** Prototype: "السيب، مسقط", or one name when the wilaya and governorate share it. */
export function joinPlace(wilayaName: string | null | undefined, governorateName: string | null | undefined): string | null {
  const w = wilayaName?.trim() || null
  const g = governorateName?.trim() || null
  if (w && g) return w === g ? w : `${w}، ${g}`
  return w ?? g
}

/**
 * The pill's text: a wilaya picked here is known at once; otherwise the
 * server's answer (nearest wilaya to the phone, or the profile's governorate);
 * otherwise "حدد موقعك".
 */
export function homeLocationLabel(choice: HomeLocationChoice, server: HomeFeedLocation | null): HomeLocationLabel {
  if (choice.kind === 'manual') {
    return { text: joinPlace(choice.wilayaName, choice.governorateName) ?? HOME_LOCATION_EMPTY_LABEL, empty: false }
  }
  if (server && server.source !== 'none') {
    const text = joinPlace(server.wilayaName, server.governorateName)
    if (text) return { text, empty: false }
  }
  return { text: HOME_LOCATION_EMPTY_LABEL, empty: true }
}
