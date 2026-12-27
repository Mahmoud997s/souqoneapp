import type { HomeFeedLocationParams } from '../api/homeFeedTypes'
import type { HomeLocationChoice } from './homeLocationStore'
import type { LocationAccess, PhonePoint } from '../../../services/location/phoneLocation'

/** What the feed is asked with. With no place of its own it asks with nothing, and the server uses the profile. */
export function homeLocationParams(
  choice: HomeLocationChoice,
  access: LocationAccess | null,
  point: PhonePoint | null,
): HomeFeedLocationParams {
  if (choice.kind === 'manual') return { wilayaId: choice.wilayaId }
  return choice.kind === 'gps' && access === 'granted' && point ? point : undefined
}
