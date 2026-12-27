import React, { memo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { GpsRow, type GpsState } from '../../../components/location/GpsRow'
import { SheetFrame } from '../../../components/ui/SheetFrame'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { HOME } from '../homeTokens'
import { GPS_STATE_TEXTS } from './gpsState'
import type { PickedWilaya } from './homeLocationStore'
import { HOME_LOCATION_TEXTS as T } from './homeLocationTexts'
import { LocationIntro } from './LocationIntro'
import type { HomeLocationSheetMode } from './useLocationSheet'
import { WilayaPicker } from './WilayaPicker'

const { or: OR } = HOME.placeSheet
const GPS_TEXTS = { title: T.gps, states: GPS_STATE_TEXTS, openSettings: T.openSettings, retry: T.retry }

export interface HomeLocationSheetProps {
  /** None while the sheet is closed. */
  mode: HomeLocationSheetMode
  gps: GpsState
  /** The place now: its governorate opens first. */
  governorateId: number | null
  /** The wilaya picked by hand. */
  wilayaId: number | null
  onClose: () => void
  onShowChooser: () => void
  onLocate: () => void
  onOpenSettings: () => void
  onPickWilaya: (wilaya: PickedWilaya) => void
}

/** The sheet behind the home's place button: a word about location on the first open, and the ways to set the place. */
export const HomeLocationSheet = memo(function HomeLocationSheet({
  mode,
  gps,
  governorateId,
  wilayaId,
  onClose,
  onShowChooser,
  onLocate,
  onOpenSettings,
  onPickWilaya,
}: HomeLocationSheetProps) {
  // What was open stays drawn while the sheet fades away.
  const [drawn, setDrawn] = useState(mode)
  if (mode && mode !== drawn) setDrawn(mode)

  return (
    <SheetFrame
      testID="home-location"
      isOpen={mode !== null}
      title={drawn === 'intro' ? T.introTitle : T.title}
      closeLabel={T.close}
      onClose={onClose}
    >
      {drawn === 'intro' ? (
        <LocationIntro onLocate={onLocate} onPick={onShowChooser} onLater={onClose} />
      ) : (
        <View style={s.chooser} testID="home-location-chooser">
          <GpsRow testID="home-location-gps" texts={GPS_TEXTS} state={gps} onLocate={onLocate} onOpenSettings={onOpenSettings} />
          <OrLine />
          <WilayaPicker governorateId={governorateId} wilayaId={wilayaId} onPick={onPickWilaya} />
        </View>
      )}
    </SheetFrame>
  )
})

function OrLine() {
  return (
    <View style={s.or}>
      <View style={s.orLine} />
      <Text style={s.orText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {T.orPick}
      </Text>
      <View style={s.orLine} />
    </View>
  )
}

const s = StyleSheet.create({
  // Lets the wilayas scroll inside the sheet instead of growing past the screen.
  chooser: { flexShrink: 1 },
  or: { flexDirection: 'row', alignItems: 'center', gap: OR.gap, marginVertical: OR.around },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.homeEdge },
  orText: { ...OR.text, color: Colors.cardSecondary },
})
