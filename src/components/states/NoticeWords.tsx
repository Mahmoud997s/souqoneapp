import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'

export interface Notice {
  title: string
  text: string
}

/** What happened and what it means, beside an icon or a small drawing. */
export function NoticeWords({ title, text }: Notice) {
  return (
    <View style={s.words}>
      <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {title}
      </Text>
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  words: { flex: 1 },
  title: {
    ...Typography.body.heavy,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: 2,
    ...Typography.small.regular,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
