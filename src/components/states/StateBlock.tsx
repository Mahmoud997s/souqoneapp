import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Typography } from '../../constants/typography'
import { STATE } from './stateTokens'
import { FloatingArt, type StateIcon } from './FloatingArt'
import type { StateArtKind } from './StateArt'

interface StateBlockProps {
  testID: string
  art: StateArtKind
  icon?: StateIcon
  title: string
  text: string
  /** Where a test reads the text on its own. */
  textTestID?: string
  /** A line under the text that the page is about, such as the address a code went to. */
  detail?: string
  /** One button, or two beside each other. None where the page's own foot holds them. */
  children?: React.ReactNode
  /** Read out at once: something went wrong. */
  isAlert?: boolean
}

/** What stands in place of a page's content: a drawing, what happened, what to do. */
export function StateBlock({ testID, art, icon, title, text, textTestID, detail, children, isAlert = false }: StateBlockProps) {
  return (
    <View testID={testID} style={s.block} accessibilityLiveRegion={isAlert ? 'assertive' : 'none'}>
      <FloatingArt kind={art} icon={icon} />
      <Text style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale} accessibilityRole="header">
        {title}
      </Text>
      <Text testID={textTestID} style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
      {detail ? (
        <Text testID={`${testID}-detail`} style={s.detail} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {detail}
        </Text>
      ) : null}
      {children ? <View style={s.buttons}>{children}</View> : null}
    </View>
  )
}

const s = StyleSheet.create({
  block: { width: STATE.width, alignSelf: 'center', alignItems: 'center' },
  title: {
    marginTop: 24,
    ...STATE.title,
    color: Colors.cardTitle,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  text: {
    marginTop: 4,
    ...STATE.text,
    color: Colors.cardSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  detail: { marginTop: 4, ...Typography.label.bold, color: Colors.primaryStrong, textAlign: 'center' },
  buttons: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, marginTop: 24 },
})
