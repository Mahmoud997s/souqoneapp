import React from 'react'
import { StyleSheet } from 'react-native'
import { Image } from 'expo-image'
import { HOME } from '../../homeTokens'

const NAME = require('../../../../../assets/images/home/app-name.png')

/** The app's name as its brand draws it. */
export function HomeWordmark() {
  return (
    <Image
      source={NAME}
      style={s.name}
      contentFit="contain"
      accessible
      accessibilityRole="header"
      accessibilityLabel="سوق ون"
    />
  )
}

const s = StyleSheet.create({
  name: { width: HOME.header.nameWidth, height: HOME.header.nameHeight },
})
