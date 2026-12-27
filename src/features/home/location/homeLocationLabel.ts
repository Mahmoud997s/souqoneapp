import type { HomeFeedLocation } from '../api/homeFeedTypes'
import type { HomeLocationChoice } from './homeLocationStore'
import { HOME_LOCATION_TEXTS } from './homeLocationTexts'

type NamedPlace = Pick<HomeFeedLocation, 'governorateName' | 'wilayaName'>

/** "مسقط، السيب", or one name when the governorate and its wilaya share it. */
export function placeName({ governorateName, wilayaName }: NamedPlace): string {
  const names = [governorateName?.trim(), wilayaName?.trim()].filter(Boolean)
  return [...new Set(names)].join('، ')
}

/** A place the browse pages can filter by. */
export interface HomeArea {
  governorateId: number
  governorateName: string | null
  wilayaId: number | null
  wilayaName: string | null
}

/** The place the header names, as ids; none until it is known. */
export function homeArea(choice: HomeLocationChoice, server: HomeFeedLocation | null): HomeArea | null {
  const place = choice.kind === 'manual' ? choice : server
  if (!place?.governorateId) return null
  const { governorateId, governorateName, wilayaId, wilayaName } = place
  return { governorateId, governorateName, wilayaId, wilayaName }
}

/** The button's text: a wilaya picked here is known at once, and the server names any other place. */
export function homeLocationLabel(choice: HomeLocationChoice, server: HomeFeedLocation | null): string {
  const place = choice.kind === 'manual' ? choice : server
  return (place && placeName(place)) || HOME_LOCATION_TEXTS.empty
}
