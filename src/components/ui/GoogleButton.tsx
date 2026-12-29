import React from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native'
import { CardSystem } from '../../constants/cardSystem'
import { BrandColors, Colors } from '../../constants/colors'
import { Radius } from '../../constants/radius'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { GoogleIcon } from './GoogleIcon'

interface GoogleButtonProps {
  testID: string
  label: string
  onPress: () => void
  busy?: boolean
  disabled?: boolean
  /** Google's own words read left to right. An Arabic label reads as the page does. */
  isArabic?: boolean
  style?: StyleProp<ViewStyle>
}

/** A white button with Google's mark, to sign in or to prove the account again. */
export function GoogleButton({ testID, label, onPress, busy = false, disabled = false, isArabic = false, style }: GoogleButtonProps) {
  return (
    <TouchableOpacity
      testID={testID}
      style={[s.button, !isArabic && s.leftToRight, style]}
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {busy ? (
        <ActivityIndicator size="small" color={BrandColors.googleText} />
      ) : (
        <>
          <GoogleIcon size={18} />
          <Text
            style={[s.text, isArabic ? s.arabic : s.english]}
            numberOfLines={1}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  button: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.googleBorder,
    backgroundColor: Colors.surface,
  },
  leftToRight: { direction: 'ltr' },
  text: { ...Typography.label.bold, color: BrandColors.googleText, textAlign: 'center' },
  english: { writingDirection: 'ltr' },
  arabic: { writingDirection: 'rtl' },
})
