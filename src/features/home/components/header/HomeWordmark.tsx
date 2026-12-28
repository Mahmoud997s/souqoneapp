import React, { useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { AppName } from '../../../../components/brand/AppName'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { TilesGlowContext } from '../blocks/HomeMotion'

const { nameWidth: width, nameHeight: height } = HOME.header
/** The page's own colour: over the page it changes nothing, so the light shows on the letters alone. */
const LIGHT = [Colors.pageClear, Colors.pageLight] as const

/** The app's name as its brand draws it. The light of the sections' pictures passes over its letters too. */
export function HomeWordmark() {
  const glow = useContext(TilesGlowContext)
  return (
    <View style={s.box}>
      <AppName width={width} height={height} />
      {glow && <PhotoGlow testID="home-name-glow" progress={glow} width={width} height={height} colors={LIGHT} />}
    </View>
  )
}

const s = StyleSheet.create({
  box: { overflow: 'hidden' },
})
