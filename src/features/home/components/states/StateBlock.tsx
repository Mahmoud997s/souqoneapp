import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../../../constants/cardSystem'
import { Colors } from '../../../../constants/colors'
import { HOME } from '../../homeTokens'
import { FloatingArt, type StateIcon } from './FloatingArt'
import type { StateArtKind } from './StateArt'

interface StateBlockProps {
  testID: string
  art: StateArtKind
  icon?: StateIcon
  title: string
  text: string
  /** One button, or two beside each other. */
  children: React.ReactNode
  /** Read out at once: something went wrong. */
  isAlert?: boolean
}

/** Every state of the page that stands in place of ads: a drawing, what happened, what to do. */
export function StateBlock({ testID, art, icon, title, text, children, isAlert = false }: StateBlockProps) {
  return (
    <View testID={testID} style={s.block} accessibilityLiveRegion={isAlert ? 'assertive' : 'none'}>
      <FloatingArt kind={art} icon={icon} />
      <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale} accessibilityRole="header">
        {title}
      </Text>
      <Text style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
      <View style={s.buttons}>{children}</View>
    </View>
  )
}

const s = StyleSheet.create({
  block: { width: HOME.state.width, alignSelf: 'center', alignItems: 'center' },
  title: {
    marginTop: 24,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: HOME.state.title,
    lineHeight: HOME.state.titleLine,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: 4,
    fontFamily: 'Almarai_400Regular',
    fontSize: HOME.state.text,
    lineHeight: HOME.state.textLine,
    color: Colors.cardSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  buttons: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, marginTop: 24 },
})
