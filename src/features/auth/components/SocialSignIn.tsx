import React, { memo } from 'react'
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GoogleIcon } from '../../../components/ui/GoogleIcon'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { BrandColors, Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
} from '../../../services/appleAuth'
import type { BusyWith } from '../model/authBusy'

const LOGIN = AUTH_COPY.login

interface SocialSignInProps {
  showApple: boolean
  busy: BusyWith
  onApple: () => void
  onGoogle: () => void
  onGuest: () => void
}

/** The other ways in: Apple, Google, or looking around without an account. */
export const SocialSignIn = memo(function SocialSignIn({ showApple, busy, onApple, onGoogle, onGuest }: SocialSignInProps) {
  return (
    <View style={s.stack}>
      {showApple ? (
        busy === 'apple' ? (
          <View style={[s.button, s.appleWaiting]}>
            <ActivityIndicator size="small" color={Colors.white} />
          </View>
        ) : (
          // Apple draws its own button, as its rules ask.
          <AppleAuthenticationButton
            buttonType={AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={Radius.md}
            style={s.apple}
            onPress={onApple}
          />
        )
      ) : null}

      <TouchableOpacity
        testID="login-google-btn"
        style={[s.button, s.google]}
        onPress={onGoogle}
        disabled={busy !== null}
        accessibilityRole="button"
        accessibilityLabel={LOGIN.googleButton}
      >
        {busy === 'google' ? (
          <ActivityIndicator size="small" color={BrandColors.googleText} />
        ) : (
          <>
            <GoogleIcon size={18} />
            <Text style={s.googleText} numberOfLines={1} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {LOGIN.googleButton}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity testID="login-guest-btn" style={[s.button, s.guest]} onPress={onGuest} accessibilityRole="button">
        <Text style={s.guestText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {LOGIN.guestButton}
        </Text>
        <Ionicons name="chevron-back" size={16} color={Colors.primaryStrong} />
      </TouchableOpacity>
    </View>
  )
})

const s = StyleSheet.create({
  stack: { gap: Spacing.space2 },
  button: {
    minHeight: Spacing.touch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space3,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  apple: { width: '100%', height: Spacing.touch },
  appleWaiting: { backgroundColor: Colors.shadowBlack, borderColor: Colors.shadowBlack },
  // Google's button reads left to right in every language.
  google: { direction: 'ltr', backgroundColor: Colors.surface, borderColor: BrandColors.googleBorder },
  googleText: { ...Typography.label.bold, color: BrandColors.googleText, writingDirection: 'ltr', textAlign: 'center' },
  guest: { backgroundColor: Colors.surface, borderColor: Colors.homeEdge },
  guestText: { ...Typography.label.bold, color: Colors.cardTitle, writingDirection: 'rtl' },
})
