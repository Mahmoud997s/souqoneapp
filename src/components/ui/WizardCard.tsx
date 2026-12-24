import React from 'react'
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native'
import { Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Shadows } from '../../constants/shadows'
import { Typography } from '../../constants/typography'

interface WizardCardProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

export function WizardCard({ title, subtitle, children, style, testID = 'wizard-card' }: WizardCardProps) {
  return (
    <View testID={testID} style={[s.card, style]}>
      <Text style={s.title}>{title}</Text>
      {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: Radius.lg,
    padding: Spacing.space4,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    gap: Spacing.space3,
    ...Shadows.wizardCard,
  },
  title: {
    ...Typography.label.heavy,
    color: Colors.slateHeading,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  subtitle: {
    ...Typography.tiny.regular,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
    marginTop: -4,
    marginBottom: 4,
  },
})
