import React, { useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Colors } from '../../../constants/colors'
import { Radius } from '../../../constants/radius'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { buildResetPasswordRoute } from '../../../navigation/authRedirect'
import { loginRoute } from '../../../navigation/listingRoutes'
import { AUTH_FIELD_LIMITS } from '../../../utils/authValidation'
import { AuthFooterLink } from '../components/AuthFooterLink'
import { AuthScreenShell } from '../components/AuthScreenShell'
import { useForgotPassword } from '../hooks/useForgotPassword'

const COPY = AUTH_COPY.forgot

export function ForgotPasswordPage() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>()
  const request = useForgotPassword()
  const submitRef = useRef<React.ComponentRef<typeof View>>(null)
  const goToSignIn = () => router.replace(loginRoute(redirect))

  if (request.sent) {
    return (
      <AuthScreenShell testID="forgot-success-shell" topBarTitle={COPY.successTopBarTitle} contentAlignment="center">
        <View style={s.body}>
          <StateBlock
            testID="forgot-sent-state"
            art="sent"
            title={COPY.successTitle}
            text={COPY.successSubtitlePrefix}
            detail={request.sentTo}
          />
          <View style={s.info}>
            <Ionicons name="information-circle-outline" size={18} color={Colors.primaryStrong} />
            <Text style={s.infoText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {COPY.successInfo}
            </Text>
          </View>
          <AppButton
            testID="forgot-success-reset-btn"
            title={COPY.successPrimaryButton}
            onPress={() => router.replace(buildResetPasswordRoute(request.sentTo, redirect))}
          />
          <AppButton testID="forgot-success-login-btn" title={COPY.successSecondaryButton} variant="outline" onPress={goToSignIn} />
        </View>
      </AuthScreenShell>
    )
  }

  return (
    <AuthScreenShell
      testID="forgot-screen-shell"
      topBarTitle={COPY.topBarTitle}
      contentAlignment="center"
      keepVisibleRef={submitRef}
    >
      <View style={s.body}>
        <StateBlock testID="forgot-state" art="forgot" icon="key-variant" title={COPY.title} text={COPY.subtitle} />
        <AppInput
          testID="forgot-email-input"
          surface="card"
          label={COPY.emailLabel}
          iconRight="mail-outline"
          value={request.email}
          onChangeText={request.changeEmail}
          placeholder={COPY.emailPlaceholder}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={AUTH_FIELD_LIMITS.emailMax}
          editable={!request.loading}
          returnKeyType="done"
          onSubmitEditing={request.submit}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
          error={request.error}
        />
        <View ref={submitRef}>
          <AppButton testID="forgot-submit-btn" title={COPY.submitButton} onPress={request.submit} loading={request.loading} />
        </View>
        <AuthFooterLink testID="forgot-login-link" prompt={COPY.footerPrompt} action={COPY.footerAction} onPress={goToSignIn} />
      </View>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space2,
    padding: Spacing.space3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  infoText: { flex: 1, ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
})
