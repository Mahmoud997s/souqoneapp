import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { toastService } from '../../../store/toastStore'
import type { HomeFeedLocationParams } from '../api/homeFeedTypes'
import type { HomePlace } from '../hooks/homeFirstPage'
import { GPS_STATE_TEXTS, gpsState, isOutside, type GpsState } from './gpsState'
import { homeArea, homeLocationLabel, placeName, type HomeArea } from './homeLocationLabel'
import { useHomeLocationStore, type HomeLocationChoice, type PickedWilaya } from './homeLocationStore'
import { HOME_LOCATION_TEXTS } from './homeLocationTexts'
import { askForLocation, openLocationSettings, readLocationAccess, type LocationAccess, type PhonePoint } from './phoneLocation'
import { usePhonePoint } from './usePhonePoint'
import { usePlaceAnswer } from './usePlaceAnswer'

/** The explainer opens this long after the first open of the home. */
export const HOME_LOCATION_INTRO_DELAY_MS = 1200
/** Away from the app longer than this, the phone may be somewhere else. */
export const HOME_LOCATION_MAX_AGE_MS = 15 * 60 * 1000
/** Asked for by the reader: a place younger than this is where they are now. */
const FRESH_MAX_AGE_MS = 60 * 1000

export type HomeLocationSheetMode = 'intro' | 'chooser' | null

/** What the feed is asked with. With no place of its own it asks with nothing, and the server uses the profile. */
export function homeLocationParams(
  choice: HomeLocationChoice,
  access: LocationAccess | null,
  point: PhonePoint | null,
): HomeFeedLocationParams {
  if (choice.kind === 'manual') return { wilayaId: choice.wilayaId }
  return choice.kind === 'gps' && access === 'granted' && point ? point : undefined
}

export interface HomeLocationState {
  /** What the feed is asked with, and whether it may be asked for yet. */
  place: HomePlace
  /** The button's text. */
  label: string
  /** The place the button names, for the pages the home opens. */
  area: HomeArea | null
  gps: GpsState
  sheet: HomeLocationSheetMode
  openChooser: () => void
  closeSheet: () => void
  locate: () => void
  openSettings: () => void
  pickWilaya: (wilaya: PickedWilaya) => void
  /** Reads the phone's place again when the home follows it, and gives the place to ask with. */
  refresh: () => Promise<HomePlace>
}

const say = (title: string) => toastService.show({ kind: 'info', title })
const sayChanged = (place: string) => toastService.show({ kind: 'success', title: HOME_LOCATION_TEXTS.changed(place) })

/**
 * The home's one place: what its button names, what the feed is ranked by, and the sheet that changes it.
 * A wilaya picked here is for the home only, and never changes the profile.
 */
export function useHomeLocation(): HomeLocationState {
  const choice = useHomeLocationStore((s) => s.choice)
  const introSeen = useHomeLocationStore((s) => s.introSeen)
  const hydrated = useHomeLocationStore((s) => s.hydrated)
  const hydrate = useHomeLocationStore((s) => s.hydrate)
  const setChoice = useHomeLocationStore((s) => s.setChoice)
  const markIntroSeen = useHomeLocationStore((s) => s.markIntroSeen)

  const [access, setAccess] = useState<LocationAccess | null>(null)
  const { point, status, hasRead, read, age } = usePhonePoint()
  const [sheet, setSheet] = useState<HomeLocationSheetMode>(null)
  /** Who waits to hear where the phone is, until the server names the place. */
  const [asking, setAsking] = useState<'opening' | 'press' | null>(null)
  const lastSearch = useRef(0)
  const isInSettings = useRef(false)

  const followsPhone = choice.kind === 'gps' && access === 'granted'
  const place = useMemo<HomePlace>(
    () => ({
      ready: hydrated && access !== null && (!followsPhone || hasRead),
      params: homeLocationParams(choice, access, point),
    }),
    [hydrated, access, followsPhone, hasRead, choice, point],
  )
  const { answer, latest, isError } = usePlaceAnswer(place)
  const phoneAnswer = followsPhone && point ? answer : null

  const checkAccess = useCallback(async () => {
    const now = await readLocationAccess()
    setAccess(now)
    return now
  }, [])

  const search = useCallback(
    async (by: 'opening' | 'press') => {
      const mine = ++lastSearch.current
      setAsking(by)
      const found = await read(by === 'opening' ? HOME_LOCATION_MAX_AGE_MS : FRESH_MAX_AGE_MS)
      // A wilaya was picked meanwhile, or the button was pressed again.
      if (mine !== lastSearch.current) return
      if (!found) {
        setAsking(null)
        say(GPS_STATE_TEXTS.notFound)
      }
      // A wilaya picked by hand stays until the phone's place is known.
      const hasPicked = useHomeLocationStore.getState().choice.kind === 'manual'
      if (by === 'press' && (found || !hasPicked)) setChoice({ kind: 'gps' })
    },
    [read, setChoice],
  )

  const onOpen = useEffectEvent(async () => {
    const [now] = await Promise.all([checkAccess(), hydrate()])
    if (useHomeLocationStore.getState().choice.kind !== 'gps') return
    if (now === 'off') say(GPS_STATE_TEXTS.off)
    if (now === 'granted') await search('opening')
  })
  const onReturn = useEffectEvent(async () => {
    const wasInSettings = isInSettings.current
    isInSettings.current = false
    if ((await checkAccess()) !== 'granted') return
    if (wasInSettings) {
      setSheet(null)
      await search('press')
    } else if (choice.kind === 'gps' && age() > HOME_LOCATION_MAX_AGE_MS) {
      await read(FRESH_MAX_AGE_MS)
    }
  })
  useEffect(() => {
    void onOpen()
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void onReturn()
    })
    return () => sub.remove()
  }, [])

  // Once, on the first open, before the phone's own question.
  const isNew = hydrated && !introSeen && choice.kind === 'none' && access === 'undetermined'
  useEffect(() => {
    if (!isNew) return
    const timer = setTimeout(() => setSheet((open) => open ?? 'intro'), HOME_LOCATION_INTRO_DELAY_MS)
    return () => clearTimeout(timer)
  }, [isNew])

  useEffect(() => {
    if (!asking || status === 'reading' || !(phoneAnswer || isError)) return
    setAsking(null)
    // The home shows its own error.
    if (!phoneAnswer) return
    if (isOutside(phoneAnswer)) {
      say(GPS_STATE_TEXTS.outside)
      if (asking === 'press') setSheet('chooser')
    } else if (asking === 'press') {
      sayChanged(placeName(phoneAnswer))
    }
  }, [asking, status, phoneAnswer, isError])

  const openChooser = useCallback(() => {
    void checkAccess()
    setSheet('chooser')
  }, [checkAccess])
  const closeSheet = useCallback(() => {
    setSheet(null)
    markIntroSeen()
  }, [markIntroSeen])

  const locate = useCallback(async () => {
    const before = await checkAccess()
    // Only the phone's settings can change these, and the sheet's row leads there.
    if (before === 'off' || before === 'blocked') return setSheet('chooser')
    // The phone's question shows over the home, not over the sheet.
    closeSheet()
    const now = before === 'granted' ? before : await askForLocation()
    setAccess(now)
    if (now === 'granted') await search('press')
    else say(HOME_LOCATION_TEXTS.refused)
  }, [checkAccess, closeSheet, search])

  const openSettings = useCallback(() => {
    if (!access) return
    isInSettings.current = true
    void openLocationSettings(access)
  }, [access])

  const pickWilaya = useCallback(
    (wilaya: PickedWilaya) => {
      lastSearch.current += 1
      setAsking(null)
      setChoice({ kind: 'manual', ...wilaya })
      setSheet(null)
      sayChanged(placeName(wilaya))
    },
    [setChoice],
  )

  const refresh = useCallback(async () => {
    const found = followsPhone ? await read(FRESH_MAX_AGE_MS) : null
    return found ? { ready: true, params: found } : place
  }, [followsPhone, read, place])

  // The phone's last place stays on the button while it is read again.
  const isLocating = (asking !== null || status === 'reading') && latest?.source !== 'gps'
  const area = useMemo(() => homeArea(choice, latest), [choice, latest])
  return {
    place,
    label: isLocating ? HOME_LOCATION_TEXTS.locating : homeLocationLabel(choice, latest),
    area,
    gps: gpsState({ access, reading: status, answer: phoneAnswer }),
    sheet,
    openChooser,
    closeSheet,
    locate,
    openSettings,
    pickWilaya,
    refresh,
  }
}
