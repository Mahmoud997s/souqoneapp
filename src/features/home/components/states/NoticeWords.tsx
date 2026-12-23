import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'

/** What happened and what it means, beside an icon or a small drawing. */
export function NoticeWords({ title, text }: { title: string; text: string }) {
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
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 21,
    color: Colors.cardTitle,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: 2,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 20,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
