import { Linking, Platform } from 'react-native'
import * as Location from 'expo-location'

/** A last known place this accurate is enough: the ads are ranked by about 1 km. */
const LAST_KNOWN_ACCURACY_M = 3000
/** No reading by then: the home goes on without the phone's place. */
export const PHONE_POINT_TIMEOUT_MS = 4000

/**
 * What the phone lets the home do.
 * - `off`: location is turned off for the whole phone.
 * - `blocked`: refused for good; only the phone's settings can allow it.
 * - `refused`: refused, and the phone still lets the home ask.
 */
export type LocationAccess = 'off' | 'blocked' | 'refused' | 'undetermined' | 'granted'

export interface PhonePoint {
  lat: number
  lng: number
}

function accessOf({ status, canAskAgain }: Location.LocationPermissionResponse): LocationAccess {
  if (status === Location.PermissionStatus.GRANTED) return 'granted'
  if (status === Location.PermissionStatus.UNDETERMINED) return 'undetermined'
  return canAskAgain ? 'refused' : 'blocked'
}

/** Asks the phone, and shows nothing. */
export async function readLocationAccess(): Promise<LocationAccess> {
  try {
    // First, because an iPhone with location off reports every app as refused.
    if (!(await Location.hasServicesEnabledAsync())) return 'off'
    return accessOf(await Location.getForegroundPermissionsAsync())
  } catch {
    // Nothing is known, so the reader's press still leads to the phone's question.
    return 'undetermined'
  }
}

/** Shows the phone's own question. */
export async function askForLocation(): Promise<LocationAccess> {
  try {
    return accessOf(await Location.requestForegroundPermissionsAsync())
  } catch {
    // No answer came, so the home may ask again.
    return 'refused'
  }
}

/** Where the phone is: its last known place when younger than `maxAge`, or one quick reading; null when neither comes in time. */
export async function readPhonePoint(maxAge: number): Promise<PhonePoint | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), PHONE_POINT_TIMEOUT_MS)
  })
  const read = async () =>
    (await Location.getLastKnownPositionAsync({ maxAge, requiredAccuracy: LAST_KNOWN_ACCURACY_M })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }))
  try {
    const place = await Promise.race([read(), timeout])
    return place && { lat: place.coords.latitude, lng: place.coords.longitude }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** The phone's page where the reader can turn location on. An iPhone opens only the app's own page. */
export async function openLocationSettings(access: LocationAccess): Promise<void> {
  const opening =
    access === 'off' && Platform.OS === 'android'
      ? Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS')
      : Linking.openSettings()
  // A phone that can't open the page leaves the reader on the sheet, with the wilayas under the row.
  await opening.catch(() => undefined)
}
