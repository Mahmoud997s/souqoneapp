import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Constants from 'expo-constants'
import { AppButton } from '../ui/AppButton'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'

interface AccountFooterProps {
  /** None for a visitor, who has nothing to sign out of. */
  onLogout?: () => void
  /** What stands between the sign-out button and the version. */
  children?: React.ReactNode
}

/** The end of the account and settings pages: sign out, and the app's version. */
export function AccountFooter({ onLogout, children }: AccountFooterProps) {
  return (
    <View style={s.footer}>
      {onLogout ? (
        <AppButton variant="dangerSoft" icon="log-out-outline" title="تسجيل الخروج" onPress={onLogout} testID="account-logout" />
      ) : null}
      {children}
      <Text style={s.version} testID="app-version">
        {`سوق ون © الإصدار ${Constants.expoConfig?.version ?? ''}`}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  footer: { gap: Spacing.space3 },
  version: { ...Typography.tiny.regular, color: Colors.textMuted, textAlign: 'center', writingDirection: 'rtl' },
})
