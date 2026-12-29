import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CardSystem } from '../../../constants/cardSystem'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'

/** What went wrong with the whole form, when it is no one field's fault. */
export function AuthAlert({ text, testID }: { text: string; testID: string }) {
  return (
    <View style={s.box} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="warning-outline" size={16} color={Colors.error} />
      <Text testID={testID} style={s.text} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {text}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    backgroundColor: Colors.dangerBg,
  },
  text: { flex: 1, ...Typography.small.bold, color: Colors.error, textAlign: 'left', writingDirection: 'rtl' },
})
