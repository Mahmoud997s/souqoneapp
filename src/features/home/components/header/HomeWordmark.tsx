import React, { useContext } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { PhotoGlow } from '../../../../components/ui/motion/PhotoGlow'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { TilesGlowContext } from '../blocks/HomeMotion'

const NAME = require('../../../../../assets/images/home/app-name.png')

const { nameWidth: width, nameHeight: height } = HOME.header
/** The page's own colour: over the page it changes nothing, so the light shows on the letters alone. */
const LIGHT = [Colors.pageClear, Colors.pageLight] as const

/** The app's name as its brand draws it. The light of the sections' pictures passes over its letters too. */
export function HomeWordmark() {
  const glow = useContext(TilesGlowContext)
  return (
    <View style={s.box}>
      <Image
        source={NAME}
        style={s.name}
        contentFit="contain"
        accessible
        accessibilityRole="header"
        accessibilityLabel="سوق ون"
      />
      {glow && <PhotoGlow testID="home-name-glow" progress={glow} width={width} height={height} colors={LIGHT} />}
    </View>
  )
}

const s = StyleSheet.create({
  box: { overflow: 'hidden' },
  name: { width, height },
})
