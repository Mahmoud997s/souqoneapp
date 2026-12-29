import React from 'react'
import { StyleSheet, Text, TouchableOpacity } from 'react-native'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

interface AuthFooterLinkProps {
  testID: string
  /** The question before the link, when there is one. */
  prompt?: string
  action: string
  onPress: () => void
}

/** The quiet way to another page, under a form. */
export function AuthFooterLink({ testID, prompt, action, onPress }: AuthFooterLinkProps) {
  return (
    <TouchableOpacity
      testID={testID}
      style={s.touch}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={prompt ? `${prompt} ${action}` : action}
    >
      <Text style={s.prompt} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {prompt ? `${prompt} ` : null}
        <Text style={s.action}>{action}</Text>
      </Text>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  touch: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  prompt: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  action: { ...Typography.small.heavy, color: Colors.primaryStrong },
})
