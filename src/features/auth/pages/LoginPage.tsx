import React, { useCallback, useRef, useState } from 'react'
import { Modal, StyleSheet, Text, type TextInput, TouchableOpacity, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { BrandStack } from '../../../components/brand/BrandStack'
import { PasswordField } from '../../../components/forms/PasswordField'
import { AppButton } from '../../../components/ui/AppButton'
import { AppInput } from '../../../components/ui/AppInput'
import { CardSystem } from '../../../constants/cardSystem'
import { AUTH_COPY } from '../../../constants/authMessages'
import { Colors } from '../../../constants/colors'
import { Spacing } from '../../../constants/spacing'
import { Typography } from '../../../constants/typography'
import { buildForgotPasswordRoute, buildRegisterRoute, toExpoHref } from '../../../navigation/authRedirect'
import { AUTH_FIELD_LIMITS } from '../../../utils/authValidation'
import { AuthAlert } from '../components/AuthAlert'
import { AuthScreenShell } from '../components/AuthScreenShell'
import { SocialSignIn } from '../components/SocialSignIn'
import { useAuthCompletion } from '../hooks/useAuthCompletion'
import { useContinueAsGuest } from '../hooks/useContinueAsGuest'
import { useLoginForm } from '../hooks/useLoginForm'
import { useSocialSignIn } from '../hooks/useSocialSignIn'
import type { BusyWith } from '../model/authBusy'
import { ConsentPage } from './ConsentPage'

const LOGIN = AUTH_COPY.login

export function LoginPage() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>()
  const [busy, setBusy] = useState<BusyWith>(null)
  const complete = useAuthCompletion(redirect)
  const form = useLoginForm({ complete, busy, setBusy })
  const social = useSocialSignIn({ complete, busy, setBusy, onStart: form.clearGeneralError })
  const continueAsGuest = useContinueAsGuest()

  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const submitRef = useRef<React.ComponentRef<typeof View>>(null)
  const focusPassword = useCallback(() => passwordRef.current?.focus(), [])

  return (
    <AuthScreenShell testID="login-screen-shell" contentAlignment="center" keepVisibleRef={submitRef}>
      <View style={s.body}>
        <BrandStack overForm />
        <View style={s.heading}>
          <Text style={s.title} accessibilityRole="header" maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {LOGIN.title}
          </Text>
          <Text style={s.subtitle} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {LOGIN.subtitle}
          </Text>
        </View>

        {form.generalError ? <AuthAlert testID="login-general-error" text={form.generalError} /> : null}

        <View style={s.fields}>
          <AppInput
            testID="login-email-input"
            surface="card"
            label={LOGIN.emailLabel}
            iconRight="mail-outline"
            value={form.email}
            onChangeText={form.changeEmail}
            placeholder={LOGIN.emailPlaceholder}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={AUTH_FIELD_LIMITS.emailMax}
            editable={busy === null}
            returnKeyType="next"
            onSubmitEditing={focusPassword}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
            error={form.errors.email}
          />
          <PasswordField
            ref={passwordRef}
            testID="login-password-input"
            surface="card"
            label={LOGIN.passwordLabel}
            value={form.password}
            onChangeText={form.changePassword}
            placeholder={LOGIN.passwordPlaceholder}
            textContentType="password"
            autoComplete="password"
            editable={busy === null}
            returnKeyType="done"
            onSubmitEditing={form.submit}
            maxFontSizeMultiplier={CardSystem.maxFontScale}
            error={form.errors.password}
          />
          <TouchableOpacity
            testID="login-forgot-link"
            style={s.forgot}
            onPress={() => router.push(buildForgotPasswordRoute(redirect))}
            accessibilityRole="button"
          >
            <Text style={s.linkText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
              {LOGIN.forgotLink}
            </Text>
          </TouchableOpacity>
          <View ref={submitRef}>
            <AppButton
              testID="login-submit-btn"
              title={LOGIN.submitButton}
              onPress={form.submit}
              loading={busy === 'password'}
              disabled={busy !== null}
            />
          </View>
        </View>

        <View style={s.divider}>
          <View style={s.line} />
          <Text style={s.dividerText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {LOGIN.divider}
          </Text>
          <View style={s.line} />
        </View>

        <SocialSignIn
          showApple={social.showApple}
          busy={busy}
          onApple={social.apple}
          onGoogle={social.google}
          onGuest={continueAsGuest}
        />

        <TouchableOpacity
          testID="login-register-link"
          style={s.register}
          onPress={() => router.push(toExpoHref(buildRegisterRoute(redirect)))}
          accessibilityRole="button"
          accessibilityLabel={`${LOGIN.footerPrompt} ${LOGIN.footerAction}`}
        >
          <Text style={s.prompt} maxFontSizeMultiplier={CardSystem.maxFontScale}>
            {LOGIN.footerPrompt} <Text style={s.linkText}>{LOGIN.footerAction}</Text>
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={social.consentNeeded} animationType="slide" onRequestClose={social.cancelConsent}>
        <ConsentPage
          consent={social.consent}
          submitting={social.confirming}
          onConfirm={social.confirmConsent}
          onBack={social.cancelConsent}
          onLeave={() => {
            social.cancelConsent()
            continueAsGuest()
          }}
        />
      </Modal>
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: { width: '100%', gap: Spacing.space3 },
  heading: { alignItems: 'center', gap: Spacing.space1 },
  title: { ...Typography.heading.heavy, color: Colors.primaryStrong, textAlign: 'center', writingDirection: 'rtl' },
  subtitle: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
  fields: { gap: Spacing.space3 },
  forgot: { alignSelf: 'flex-start', minHeight: Spacing.touch, justifyContent: 'center', marginVertical: -Spacing.space2 },
  linkText: { ...Typography.small.heavy, color: Colors.primaryStrong, writingDirection: 'rtl' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3 },
  line: { flex: 1, height: 1, backgroundColor: Colors.homeEdge },
  dividerText: { ...Typography.small.regular, color: Colors.cardSecondary, writingDirection: 'rtl' },
  register: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  prompt: { ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'center', writingDirection: 'rtl' },
})
