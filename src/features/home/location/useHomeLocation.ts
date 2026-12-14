import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Linking } from 'react-native'
import * as Location from 'expo-location'
import { toastService } from '../../../store/toastStore'
import type { HomeFeedLocation, HomeFeedLocationParams } from '../api/homeFeedTypes'
import { homeLocationLabel, type HomeLocationLabel } from './homeLocationLabel'
import { useHomeLocationStore, type HomeLocationChoice } from './homeLocationStore'
import { HOME_LOCATION_TEXTS } from './homeLocationTexts'

/** Prototype: the explainer opens 1.2 s after the first open of the new home. */
export const HOME_LOCATION_INTRO_DELAY_MS = 1200
/** A last known place this fresh is used as is (a place for ranking, about 1 km is enough). */
const LAST_KNOWN_MAX_AGE_MS = 15 * 60 * 1000
const LAST_KNOWN_ACCURACY_M = 3000
/** No reading by then: the home goes on with the profile's governorate. */
export const HOME_LOCATION_READ_TIMEOUT_MS = 4000

export type HomeLocationPermission = 'unknown' | 'undetermined' | 'granted' | 'denied'
export type HomeLocationSheetMode = 'intro' | 'chooser' | null

export interface HomeLocationPoint {
  lat: number
  lng: number
}

function toPermission(status: Location.PermissionStatus | string): HomeLocationPermission {
  if (status === 'granted') return 'granted'
  if (status === 'denied') return 'denied'
  return 'undetermined'
}

/** The phone's place for ranking: the last known one when fresh, else one quick low-accuracy reading. */
export async function readHomePoint(timeoutMs = HOME_LOCATION_READ_TIMEOUT_MS): Promise<HomeLocationPoint | null> {
  try {
    const last = await Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: LAST_KNOWN_ACCURACY_M,
    })
    if (last) return { lat: last.coords.latitude, lng: last.coords.longitude }
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs)
    })
    const current = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), timeout])
    if (timer) clearTimeout(timer)
    return current ? { lat: current.coords.latitude, lng: current.coords.longitude } : null
  } catch {
    return null
  }
}

/** What the feed is asked with. GPS without a reading asks with nothing: the server uses the profile. */
export function homeLocationParams(choice: HomeLocationChoice, permission: HomeLocationPermission, point: HomeLocationPoint | null): HomeFeedLocationParams {
  if (choice.kind === 'manual') return { wilayaId: choice.wilayaId }
  if (choice.kind === 'gps' && permission === 'granted' && point) return { lat: point.lat, lng: point.lng }
  return undefined
}

export interface UseHomeLocationOptions {
  /**
   * The server flag. While it is off nothing runs: no permission is read or
   * asked, no place is read, and nothing is sent (privacy, as on the old home).
   */
  enabled: boolean
  /** The server's answer for the current feed (page one's `location`). */
  serverLocation: HomeFeedLocation | null
}

export interface HomeLocationState {
  /** The feed may ask now (the saved choice is read and, with GPS, the reading is done). */
  ready: boolean
  params: HomeFeedLocationParams
  label: HomeLocationLabel
  permission: HomeLocationPermission
  /** Using GPS right now (the chooser's "مستخدم دلوقتي"). */
  usingGps: boolean
  sheet: HomeLocationSheetMode
  openChooser: () => void
  showChooser: () => void
  closeSheet: () => void
  locateMe: () => void
  pickWilaya: (pick: { wilayaId: number; wilayaName: string; governorateId: number; governorateName: string }) => void
}

/**
 * The home's one place (plan D15, G5): what the header pill shows, what the
 * feed is ranked by, and the sheet that changes it.
 *
 * First open of the new home: the short explainer, then Apple's prompt (while
 * using the app only). If it is refused: the profile's governorate, else
 * "حدد موقعك". A wilaya picked in the sheet is for the home only.
 */
export function useHomeLocation({ enabled, serverLocation }: UseHomeLocationOptions): HomeLocationState {
  const choice = useHomeLocationStore((s) => s.choice)
  const introSeen = useHomeLocationStore((s) => s.introSeen)
  const hydrated = useHomeLocationStore((s) => s.hydrated)
  const hydrate = useHomeLocationStore((s) => s.hydrate)
  const setChoice = useHomeLocationStore((s) => s.setChoice)
  const markIntroSeen = useHomeLocationStore((s) => s.markIntroSeen)

  const [permission, setPermission] = useState<HomeLocationPermission>('unknown')
  const [canAskAgain, setCanAskAgain] = useState(true)
  const [point, setPoint] = useState<HomeLocationPoint | null>(null)
  const [reading, setReading] = useState(false)
  const [readDone, setReadDone] = useState(false)
  const [sheet, setSheet] = useState<HomeLocationSheetMode>(null)

  useEffect(() => {
    if (enabled) void hydrate()
  }, [enabled, hydrate])

  // Permission status only (no prompt), and again when the app comes back from the phone's settings.
  const refreshPermission = useCallback(async () => {
    try {
      const res = await Location.getForegroundPermissionsAsync()
      setPermission(toPermission(res.status))
      setCanAskAgain(res.canAskAgain !== false)
    } catch {
      setPermission('undetermined')
    }
  }, [])
  useEffect(() => {
    if (!enabled) return
    void refreshPermission()
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refreshPermission()
    })
    return () => sub.remove()
  }, [enabled, refreshPermission])

  // GPS: one reading per open while the permission holds.
  const wantsPoint = enabled && hydrated && choice.kind === 'gps' && permission === 'granted'
  useEffect(() => {
    if (permission === 'granted') return
    setPoint(null)
    setReadDone(false)
  }, [permission])
  useEffect(() => {
    if (!wantsPoint || point || reading || readDone) return
    let alive = true
    setReading(true)
    void readHomePoint().then((p) => {
      if (!alive) return
      setPoint(p)
      setReading(false)
      setReadDone(true)
    })
    return () => {
      alive = false
      setReading(false)
    }
    // point and reading are what this effect sets.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsPoint])

  const ready =
    enabled && hydrated && permission !== 'unknown' && (choice.kind !== 'gps' || permission !== 'granted' || readDone)

  // The first open: the explainer, once, before Apple's prompt (prototype).
  useEffect(() => {
    if (!enabled || !hydrated || introSeen || choice.kind !== 'none' || permission !== 'undetermined') return
    const t = setTimeout(() => setSheet((s) => s ?? 'intro'), HOME_LOCATION_INTRO_DELAY_MS)
    return () => clearTimeout(t)
  }, [enabled, hydrated, introSeen, choice.kind, permission])

  const lat = point?.lat
  const lng = point?.lng
  const wilayaId = choice.kind === 'manual' ? choice.wilayaId : null
  const params = useMemo<HomeFeedLocationParams>(
    () => homeLocationParams(choice, permission, lat !== undefined && lng !== undefined ? { lat, lng } : null),
    // The parts decide the place; the objects are rebuilt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choice.kind, wilayaId, permission, lat, lng],
  )

  // The pill keeps the last answer while the next one loads, so it never blinks to empty.
  const lastServer = useRef<HomeFeedLocation | null>(null)
  if (serverLocation) lastServer.current = serverLocation
  const server = serverLocation ?? lastServer.current
  const label = homeLocationLabel(choice, server)

  // After "use my location", the server names the nearest wilaya; say it once.
  const gpsToastPending = useRef(false)
  useEffect(() => {
    if (!gpsToastPending.current || !serverLocation || serverLocation.source !== 'gps') return
    gpsToastPending.current = false
    if (serverLocation.wilayaName) {
      toastService.show({ kind: 'success', title: HOME_LOCATION_TEXTS.rankedNear(serverLocation.wilayaName) })
    }
  }, [serverLocation])

  const closeSheet = useCallback(() => {
    setSheet(null)
    markIntroSeen()
  }, [markIntroSeen])

  const openChooser = useCallback(() => {
    void refreshPermission()
    setSheet('chooser')
  }, [refreshPermission])

  const locateMe = useCallback(() => {
    void (async () => {
      if (permission === 'denied' && !canAskAgain) {
        // Prototype: "الإذن مقفول": the phone's settings is the only place to turn it on.
        setSheet(null)
        markIntroSeen()
        await Linking.openSettings().catch(() => {})
        return
      }
      // Apple's prompt shows over the app, so the sheet goes first.
      setSheet(null)
      let granted = permission === 'granted'
      if (!granted) {
        try {
          const res = await Location.requestForegroundPermissionsAsync()
          setPermission(toPermission(res.status))
          setCanAskAgain(res.canAskAgain !== false)
          granted = res.status === 'granted'
        } catch {
          granted = false
        }
      }
      if (!granted) {
        markIntroSeen()
        toastService.show({ kind: 'info', title: HOME_LOCATION_TEXTS.deniedHint })
        return
      }
      setReading(true)
      const p = await readHomePoint()
      setPoint(p)
      setReading(false)
      setReadDone(true)
      gpsToastPending.current = p !== null
      setChoice({ kind: 'gps' })
    })()
  }, [permission, canAskAgain, markIntroSeen, setChoice])

  const pickWilaya = useCallback<HomeLocationState['pickWilaya']>(
    (pick) => {
      setChoice({ kind: 'manual', ...pick })
      setSheet(null)
      gpsToastPending.current = false
      toastService.show({ kind: 'success', title: HOME_LOCATION_TEXTS.rankedNear(pick.wilayaName) })
    },
    [setChoice],
  )

  const showChooser = useCallback(() => setSheet('chooser'), [])

  return {
    ready,
    params,
    label,
    permission,
    usingGps: choice.kind === 'gps' && permission === 'granted' && point !== null,
    sheet: enabled ? sheet : null,
    openChooser,
    showChooser,
    closeSheet,
    locateMe,
    pickWilaya,
  }
}
