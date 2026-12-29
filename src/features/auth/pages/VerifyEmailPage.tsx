import React, { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { OtpCodeInput } from '../../../components/forms/OtpCodeInput'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Spacing } from '../../../constants/spacing'
import { AuthFooterLink } from '../components/AuthFooterLink'
import { AuthScreenShell } from '../components/AuthScreenShell'
import { ChangeEmailSheet } from '../components/ChangeEmailSheet'
import { ResendTimer } from '../components/ResendTimer'
import { useVerifyEmail } from '../hooks/useVerifyEmail'

const COPY = AUTH_COPY.verify

export function VerifyEmailPage() {
  const { email, redirect } = useLocalSearchParams<{ email?: string; redirect?: string }>()
  const check = useVerifyEmail(redirect)
  const [changing, setChanging] = useState(false)
  const submitRef = useRef<React.ComponentRef<typeof View>>(null)

  return (
    <AuthScreenShell
      testID="verify-screen-shell"
      topBarTitle={COPY.topBarTitle}
      onBackPress={check.leave}
      contentAlignment="center"
      keyboardDismissMode="none"
      keepVisibleRef={submitRef}
    >
      <View style={s.body}>
        <StateBlock
          testID="verify-state"
          art="mail"
          title={COPY.title}
          text={COPY.subtitle}
          detail={check.pending?.email || email}
        />
        <OtpCodeInput
          digits={check.otp}
          onChangeDigits={check.changeOtp}
          error={check.error}
          disabled={check.loading}
          testIDPrefix="verify-otp"
          accessibilityPrefix={COPY.otpBoxAccessibilityPrefix}
          errorTestID="verify-error-text"
        />
        {/* A new token is a new code, so the wait starts over. */}
        <ResendTimer key={check.pending?.token} onResend={check.resend} />
        <View ref={submitRef}>
          <AppButton testID="verify-submit-btn" title={COPY.submitButton} onPress={check.submit} loading={check.loading} />
        </View>
        <AuthFooterLink testID="verify-change-email-btn" action={COPY.changeEmail} onPress={() => setChanging(true)} />
      </View>
      {changing ? <ChangeEmailSheet onClose={() => setChanging(false)} onSubmit={check.changeEmail} /> : null}
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
})
