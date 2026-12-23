import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'

/** The app's name, written out until its own logo file arrives; that one takes this place, at this height. */
export function HomeWordmark() {
  return (
    <Text style={s.name} accessibilityRole="header" numberOfLines={1} allowFontScaling={false}>
      سوق ون
    </Text>
  )
}

const s = StyleSheet.create({
  name: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 22,
    lineHeight: HOME.header.nameHeight,
    color: Colors.primaryStrong,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
