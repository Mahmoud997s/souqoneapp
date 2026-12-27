import type { LocationAccess } from './phoneLocation'
import type { PhonePointStatus } from './usePhonePoint'

/** What keeps the app from the phone's place, or that it is on its way. */
export type PhonePlaceState = 'locating' | 'off' | 'blocked' | 'notFound'

/** None of these when the place is known, or nobody has asked for it. */
export function phonePlaceState(access: LocationAccess | null, reading: PhonePointStatus): PhonePlaceState | null {
  if (reading === 'reading') return 'locating'
  if (access === 'off' || access === 'blocked') return access
  return reading === 'failed' ? 'notFound' : null
}
