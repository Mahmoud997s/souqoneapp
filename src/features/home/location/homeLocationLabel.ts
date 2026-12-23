import type { HomeFeedLocation } from '../api/homeFeedTypes'
import type { HomeLocationChoice } from './homeLocationStore'

/** Shown in the header pill when the home has no place (plan D15). */
export const HOME_LOCATION_EMPTY_LABEL = 'حدد موقعك'

/** Prototype: "السيب، مسقط", or one name when the wilaya and governorate share it. */
export function joinPlace(wilayaName: string | null | undefined, governorateName: string | null | undefined): string | null {
  const w = wilayaName?.trim() || null
  const g = governorateName?.trim() || null
  if (w && g) return w === g ? w : `${w}، ${g}`
  return w ?? g
}

/** A place the browse pages can filter by. */
export interface HomeArea {
  governorateId: number
  governorateName: string | null
  wilayaId: number | null
}

/** The place the header names, as ids; none until it is known. */
export function homeArea(choice: HomeLocationChoice, server: HomeFeedLocation | null): HomeArea | null {
  const place = choice.kind === 'manual' ? choice : server
  if (!place?.governorateId) return null
  const { governorateId, governorateName, wilayaId } = place
  return { governorateId, governorateName, wilayaId }
}

/**
 * The pill's text: a wilaya picked here is known at once; otherwise the
 * server's answer (nearest wilaya to the phone, or the profile's governorate);
 * otherwise "حدد موقعك".
 */
export function homeLocationLabel(choice: HomeLocationChoice, server: HomeFeedLocation | null): string {
  if (choice.kind === 'manual') {
    return joinPlace(choice.wilayaName, choice.governorateName) ?? HOME_LOCATION_EMPTY_LABEL
  }
  if (server && server.source !== 'none') {
    const text = joinPlace(server.wilayaName, server.governorateName)
    if (text) return text
  }
  return HOME_LOCATION_EMPTY_LABEL
}
