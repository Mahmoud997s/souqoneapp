import React, { useState } from 'react'
import { View } from 'react-native'
import { GpsRow } from '../../../../components/location/GpsRow'
import { BROWSE_TEXTS } from '../../browseTexts'
import { useNearMe } from '../../hooks/useNearMe'
import type { MapPoint } from '../../model/filters'
import { rowStyles } from './rowStyles'
import { SwitchRow } from './SwitchRow'

const { nearMe: T, retry } = BROWSE_TEXTS
const GPS_TEXTS = { title: T.title, states: T.states, openSettings: T.openSettings, retry }

interface NearMeRowProps {
  /** A card that says at once what keeps the page from the phone's place, or a switch that says it once it is tapped. */
  look: 'card' | 'switch'
  isOn: boolean
  onChange: (place: MapPoint | undefined) => void
}

/** Turns "near me" on, once the phone has said where it is, and off. */
export function NearMeRow({ look, isOn, onChange }: NearMeRowProps) {
  const { state, isAllowed, locate, openSettings } = useNearMe(onChange)
  const [isTapped, setTapped] = useState(false)
  const press = () => {
    if (isOn) return onChange(undefined)
    setTapped(true)
    void locate()
  }
  const isWrong = state !== null && state !== 'locating'
  if (look === 'switch' && !(isWrong && isTapped)) {
    return (
      <SwitchRow
        testID="browse-near"
        name={T.title}
        note={isAllowed ? T.near : T.asks}
        isOn={isOn}
        isBusy={state === 'locating'}
        onPress={press}
      />
    )
  }
  return (
    <View style={look === 'switch' && rowStyles.block}>
      <GpsRow testID="browse-near" texts={GPS_TEXTS} state={state ?? (isOn ? 'inUse' : 'idle')} onLocate={press} onOpenSettings={openSettings} />
    </View>
  )
}
