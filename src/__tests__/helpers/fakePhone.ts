import type { LocationPermissionResponse, PermissionStatus } from 'expo-location'

interface Fix {
  coords: { latitude: number; longitude: number }
}

/** The phone's location, as the settings and the reader's answers leave it. */
export const phone = {
  isLocationOn: true,
  permission: 'undetermined' as `${PermissionStatus}`,
  canAskAgain: true,
  /** What the reader answers to the phone's own question. */
  reply: 'granted' as 'granted' | 'refused' | 'refusedForGood',
  /** Where the phone was a moment ago. */
  lastKnown: null as Fix | null,
  /** The reading it takes now. */
  takeReading: async (): Promise<Fix | null> => null,
  questions: 0,
  /** How old a last known place each reading accepted. */
  readings: [] as number[],
}

const FACTORY = { ...phone }

export function resetPhone(over: Partial<typeof phone> = {}) {
  Object.assign(phone, FACTORY, { readings: [] }, over)
}

export const at = (latitude: number, longitude: number): Fix => ({ coords: { latitude, longitude } })

const permission = () => ({ status: phone.permission, canAskAgain: phone.canAskAgain }) as LocationPermissionResponse

/** Stands in for the expo-location module. */
export const expoLocation = {
  Accuracy: { Low: 2 },
  PermissionStatus: { GRANTED: 'granted', UNDETERMINED: 'undetermined', DENIED: 'denied' },
  hasServicesEnabledAsync: async () => phone.isLocationOn,
  getForegroundPermissionsAsync: async () => permission(),
  requestForegroundPermissionsAsync: async () => {
    phone.questions += 1
    phone.permission = phone.reply === 'granted' ? 'granted' : 'denied'
    phone.canAskAgain = phone.reply !== 'refusedForGood'
    return permission()
  },
  getLastKnownPositionAsync: async ({ maxAge }: { maxAge: number }) => {
    phone.readings.push(maxAge)
    return phone.lastKnown
  },
  getCurrentPositionAsync: () => phone.takeReading(),
}
