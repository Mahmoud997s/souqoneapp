import React, { useCallback, useRef } from 'react'
import { StyleSheet, type TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { OtpCodeInput } from '../../../components/forms/OtpCodeInput'
import { PasswordField } from '../../../components/forms/PasswordField'
import { StateBlock } from '../../../components/states/StateBlock'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Spacing } from '../../../constants/spacing'
import { loginRoute } from '../../../navigation/listingRoutes'
import { AUTH_FIELD_LIMITS } from '../../../utils/authValidation'
import { AuthAlert } from '../components/AuthAlert'
import { AuthFooterLink } from '../components/AuthFooterLink'
import { AuthScreenShell } from '../components/AuthScreenShell'
import { useResetPassword } from '../hooks/useResetPassword'

const COPY = AUTH_COPY.reset

type InputRef = React.ComponentRef<typeof TextInput>

export function ResetPasswordPage() {
  const { email: paramEmail, redirect } = useLocalSearchParams<{ email?: string; redirect?: string }>()
  const givenEmail = paramEmail ? decodeURIComponent(paramEmail) : ''
  const form = useResetPassword(givenEmail)

  const passwordRef = useRef<InputRef>(null)
  const confirmRef = useRef<InputRef>(null)
  const submitRef = useRef<React.ComponentRef<typeof View>>(null)
  const focusPassword = useCallback(() => passwordRef.current?.focus(), [])
  const goToSignIn = () => router.replace(loginRoute(redirect))

  if (form.done) {
    return (
      <AuthScreenShell
        testID="reset-success-shell"
        topBarTitle={COPY.successTopBarTitle}
        onBackPress={goToSignIn}
        contentAlignment="center"
      >
        <View style={s.body}>
          <StateBlock testID="reset-done-state" art="end" title={COPY.successTitle} text={COPY.successSubtitle} />
          <AppButton testID="reset-success-login-btn" title={COPY.successPrimaryButton} onPress={goToSignIn} />
        </View>
      </AuthScreenShell>
    )
  }

  return (
    <AuthScreenShell
      testID="reset-screen-shell"
      topBarTitle={COPY.topBarTitle}
      keepVisibleRef={submitRef}
      pinnedFooter={
        <View>
          <View ref={submitRef}>
            <AppButton testID="reset-submit-btn" title={COPY.submitButton} onPress={form.submit} loading={form.loading} />
          </View>
          <AuthFooterLink
            testID="reset-login-link"
            prompt={AUTH_COPY.forgot.footerPrompt}
            action={AUTH_COPY.forgot.footerAction}
            onPress={goToSignIn}
          />
        </View>
      }
    >
      <View style={s.body}>
        <StateBlock
          testID="reset-state"
          art="reset"
          icon="lock-outline"
          title={COPY.title}
          text={COPY.subtitle}
          detail={givenEmail || undefined}
        />
        {form.generalError ? <AuthAlert testID="reset-general-error" text={form.generalError} /> : null}
        {givenEmail ? null : (
          <AppInput
            testID="reset-email-input"
            surface="card"
            label={COPY.emailLabel}
            iconRight="mail-outline"
            value={form.email}
            onChangeText={form.changeEmail}
            placeholder={COPY.emailPlaceholder}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={AUTH_FIELD_LIMITS.emailMax}
            editable={!form.loading}
            returnKeyType="next"
            maxFontSizeMultiplier={CardSystem.maxFontScale}
            error={form.errors.email}
          />
        )}
        <OtpCodeInput
          digits={form.otp}
          onChangeDigits={form.changeOtp}
          error={form.errors.code}
          disabled={form.loading}
          testIDPrefix="reset-otp"
          accessibilityPrefix={AUTH_COPY.verify.otpBoxAccessibilityPrefix}
          errorTestID="reset-code-error"
          onCompleteLastDigit={focusPassword}
        />
        <PasswordField
          ref={passwordRef}
          testID="reset-password-input"
          surface="card"
          label={COPY.newPasswordLabel}
          value={form.password}
          onChangeText={form.changePassword}
          placeholder={COPY.newPasswordPlaceholder}
          textContentType="newPassword"
          autoComplete="new-password"
          editable={!form.loading}
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
          error={form.errors.password}
        />
        <PasswordField
          ref={confirmRef}
          testID="reset-confirm-input"
          surface="card"
          label={COPY.confirmPasswordLabel}
          value={form.confirm}
          onChangeText={form.changeConfirm}
          placeholder={COPY.confirmPasswordPlaceholder}
          textContentType="newPassword"
          autoComplete="new-password"
          editable={!form.loading}
          returnKeyType="done"
          onSubmitEditing={form.submit}
          maxFontSizeMultiplier={CardSystem.maxFontScale}
          error={form.errors.confirm}
        />
      </View>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
})
