import type { GpsState } from '../../../components/location/GpsRow'
import type { LocationAccess } from '../../../services/location/phoneLocation'
import type { PhonePointStatus } from '../../../services/location/usePhonePoint'
import type { HomeFeedLocation } from '../api/homeFeedTypes'

export const GPS_STATE_TEXTS: Record<GpsState, string> = {
  idle: 'تحديد تلقائي عبر GPS',
  inUse: 'مستخدم الآن',
  locating: 'جارٍ تحديد موقعك',
  blocked: 'إذن الموقع مرفوض',
  off: 'خدمة الموقع مغلقة',
  notFound: 'تعذّر تحديد موقعك',
  outside: 'موقعك خارج عُمان',
}

interface GpsFacts {
  access: LocationAccess | null
  reading: PhonePointStatus
  /** The server's answer for the phone's place; none while the home asks with another place, or the answer is on its way. */
  answer: HomeFeedLocation | null
}

export function gpsState({ access, reading, answer }: GpsFacts): GpsState {
  if (reading === 'reading') return 'locating'
  if (access === 'off' || access === 'blocked') return access
  if (reading === 'failed') return 'notFound'
  if (!answer) return 'idle'
  if (answer.source === 'gps') return 'inUse'
  // Any other source is what the server went on to after it could not name the phone's wilaya.
  return answer.outsideServiceArea ? 'outside' : 'notFound'
}
