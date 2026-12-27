import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { askForLocation, openLocationSettings, readLocationAccess, type LocationAccess } from '../../../services/location/phoneLocation'
import { phonePlaceState } from '../../../services/location/phonePlaceState'
import { roundCoordinate } from '../../../services/location/roundCoordinate'
import { usePhonePoint } from '../../../services/location/usePhonePoint'
import type { MapPoint } from '../model/filters'

/** A place younger than this is where the reader is now. */
const FRESH_MAX_AGE_MS = 60 * 1000

/** Finds where the phone is when the reader asks, and says what stands in the way. */
export function useNearMe(onFound: (place: MapPoint) => void) {
  const [access, setAccess] = useState<LocationAccess | null>(null)
  const { status, read } = usePhonePoint()
  const isInSettings = useRef(false)
  /** Who hears of the place now; nobody once the reader has left. */
  const listener = useRef<typeof onFound | null>(null)
  useEffect(() => {
    listener.current = onFound
    return () => {
      listener.current = null
    }
  }, [onFound])

  const find = useCallback(async () => {
    const found = await read(FRESH_MAX_AGE_MS)
    if (found) listener.current?.({ lat: roundCoordinate(found.lat), lng: roundCoordinate(found.lng) })
  }, [read])

  const locate = useCallback(async () => {
    const before = await readLocationAccess()
    // Only the phone's settings can change the other answers.
    const now = before === 'undetermined' || before === 'refused' ? await askForLocation() : before
    setAccess(now)
    if (now === 'granted') await find()
  }, [find])

  const openSettings = useCallback(() => {
    if (!access) return
    isInSettings.current = true
    void openLocationSettings(access)
  }, [access])

  const checkAccess = useEffectEvent(async () => {
    const wasInSettings = isInSettings.current
    isInSettings.current = false
    const now = await readLocationAccess()
    setAccess(now)
    if (wasInSettings && now === 'granted') await find()
  })
  useEffect(() => {
    void checkAccess()
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void checkAccess()
    })
    return () => sub.remove()
  }, [])

  return { isAllowed: access === 'granted', state: phonePlaceState(access, status), locate, openSettings }
}
