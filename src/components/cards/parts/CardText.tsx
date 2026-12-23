import React from 'react'
import { StyleSheet, Text, type TextProps } from 'react-native'
import { CardSystem } from '../../../constants/cardSystem'

/** One line of card text: right to left, cut with "…", and as big as the phone's font setting lets a card grow. */
export function CardText({ style, ...props }: TextProps) {
  return (
    <Text maxFontSizeMultiplier={CardSystem.maxFontScale} numberOfLines={1} {...props} style={[s.text, style]} />
  )
}

const s = StyleSheet.create({
  text: {
    textAlign: 'left',
    writingDirection: 'rtl',
  },
})
