import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'

/** Between the phone's place and the places to pick from. */
export function OrLine({ text }: { text: string }) {
  return (
    <View style={s.row}>
      <View style={s.line} />
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
      <View style={s.line} />
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  line: { flex: 1, height: 1, backgroundColor: Colors.homeEdge },
  text: { ...Typography.small.bold, color: Colors.cardSecondary, writingDirection: 'rtl' },
})
