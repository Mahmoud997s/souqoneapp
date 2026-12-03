import { useRef, useState } from 'react'
import { StyleSheet, Text, type TextInput, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { authApi } from '../../src/api/auth'
import { AppButton } from '../../src/components/ui/AppButton'
import { AppInput } from '../../src/components/ui/AppInput'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import { AuthScreenShell } from '../../src/components/auth/AuthScreenShell'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../../src/constants/authMessages'
import { Colors } from '../../src/constants/colors'
import { RTLText } from '../../src/constants/rtl'
import { Spacing } from '../../src/constants/spacing'
import { Typography, lineHeightFor } from '../../src/constants/typography'
import {
  buildResetPasswordPayload,
  extractAuthHttpError,
  resolveSafeAuthErrorMessage,
} from '../../src/utils/authPayloads'
import { AUTH_FIELD_LIMITS, normalizeEmail, validateResetPassword } from '../../src/utils/authValidation'

export default function ResetPasswordScreen() {
  const { email: paramEmail } = useLocalSearchParams<{ email?: string }>()

  const [email, setEmail] = useState(paramEmail ? decodeURIComponent(paramEmail) : '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showCPw, setShowCPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState(false)

  const codeRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)
  const confirmRef = useRef<TextInput>(null)

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (generalError) setGeneralError('')
  }

  const handleReset = async () => {
    if (loading) return
    setGeneralError('')

    const cleanEmail = normalizeEmail(email)
    const valResult = validateResetPassword({
      email: cleanEmail,
      code,
      password,
      confirmPassword: confirm,
    })

    if (!valResult.isValid) {
      setErrors(valResult.errors)
      return
    }

    setLoading(true)
    try {
      await authApi.resetPassword(
        buildResetPasswordPayload({
          email,
          code,
          password,
        })
      )
      setSuccess(true)
    } catch (e: unknown) {
      const { rawServerMessage } = extractAuthHttpError(e)
      const safeMsg = resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.genericError)
      const lowerRaw = (rawServerMessage ?? '').toLowerCase()

      if (safeMsg.includes('رمز') || lowerRaw.includes('code')) {
        setErrors((prev) => ({ ...prev, code: safeMsg }))
      } else if (safeMsg.includes('البريد') || lowerRaw.includes('email')) {
        setErrors((prev) => ({ ...prev, email: safeMsg }))
      } else if (safeMsg.includes('كلمة المرور') || lowerRaw.includes('password')) {
        setErrors((prev) => ({ ...prev, password: safeMsg }))
      } else {
        setGeneralError(safeMsg)
      }
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthScreenShell
        testID="reset-success-shell"
        topBarTitle={AUTH_COPY.reset.successTopBarTitle}
        onBackPress={() => router.replace('/(auth)/login')}
        contentAlignment="center"
      >
        {(metrics) => (
          <View style={{ gap: metrics.sectionGap }}>
            <View style={[s.hero, { gap: metrics.headerGap }]}>
              <AuthLogoDisc
                variant="icon"
                icon="checkmark-circle-outline"
                tone="success"
                size={metrics.iconTileSize}
                testID="reset-success-disc"
              />
              <Text
                style={s.title}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.reset.successTitle}
              </Text>
              <Text
                style={s.subtitle}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.reset.successSubtitle}
              </Text>
            </View>

            <GlassButtonBar testID="reset-success-login-bar">
              <AppButton
                testID="reset-success-login-btn"
                title={AUTH_COPY.reset.successPrimaryButton}
                onPress={() => router.replace('/(auth)/login')}
                icon="log-in-outline"
              />
            </GlassButtonBar>
          </View>
        )}
      </AuthScreenShell>
    )
  }

  return (
    <AuthScreenShell
      testID="reset-screen-shell"
      topBarTitle={AUTH_COPY.reset.topBarTitle}
      contentAlignment="center"
    >
      {(metrics) => (
        <View style={{ gap: metrics.sectionGap }}>
          <View style={[s.hero, { gap: metrics.headerGap }]}>
            <AuthLogoDisc
              variant="icon"
              icon="shield-checkmark-outline"
              size={metrics.iconTileSize}
              testID="reset-logo-disc"
            />
            <Text
              style={s.title}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.reset.title}
            </Text>
            <Text
              style={s.subtitle}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.reset.subtitle}
            </Text>
          </View>

          {generalError ? (
            <Text
              testID="reset-general-error"
              style={s.generalError}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {generalError}
            </Text>
          ) : null}

          <View style={{ gap: metrics.fieldGap, marginTop: metrics.topFieldMargin }}>
            <AppInput
              testID="reset-email-input"
              label={AUTH_COPY.reset.emailLabel}
              labelStyle="notched"
              labelBackground={Colors.surfaceAlt}
              iconRight="mail-outline"
              value={email}
              onChangeText={(v) => {
                setEmail(v)
                clearFieldError('email')
              }}
              placeholder={AUTH_COPY.reset.emailPlaceholder}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={AUTH_FIELD_LIMITS.emailMax}
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => codeRef.current?.focus()}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.email}
            />

            <AppInput
              ref={codeRef}
              testID="reset-code-input"
              label={AUTH_COPY.reset.codeLabel}
              labelStyle="notched"
              labelBackground={Colors.surfaceAlt}
              iconRight="shield-checkmark-outline"
              value={code}
              onChangeText={(v) => {
                setCode(v)
                clearFieldError('code')
              }}
              placeholder={AUTH_COPY.reset.codePlaceholder}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={AUTH_FIELD_LIMITS.otpLength}
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.code}
            />

            <AppInput
              ref={passwordRef}
              testID="reset-password-input"
              label={AUTH_COPY.reset.newPasswordLabel}
              labelStyle="notched"
              labelBackground={Colors.surfaceAlt}
              iconRight="lock-closed-outline"
              iconLeft={showPw ? 'eye' : 'eye-off'}
              onIconLeftPress={() => setShowPw((v) => !v)}
              iconLeftAccessibilityLabel={
                showPw ? AUTH_COPY.common.hidePasswordLabel : AUTH_COPY.common.showPasswordLabel
              }
              value={password}
              onChangeText={(v) => {
                setPassword(v)
                clearFieldError('password')
              }}
              placeholder={AUTH_COPY.reset.newPasswordPlaceholder}
              secureTextEntry={!showPw}
              textContentType="newPassword"
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.password}
            />

            <AppInput
              ref={confirmRef}
              testID="reset-confirm-input"
              label={AUTH_COPY.reset.confirmPasswordLabel}
              labelStyle="notched"
              labelBackground={Colors.surfaceAlt}
              iconRight="lock-closed-outline"
              iconLeft={showCPw ? 'eye' : 'eye-off'}
              onIconLeftPress={() => setShowCPw((v) => !v)}
              iconLeftAccessibilityLabel={
                showCPw ? AUTH_COPY.common.hidePasswordLabel : AUTH_COPY.common.showPasswordLabel
              }
              value={confirm}
              onChangeText={(v) => {
                setConfirm(v)
                clearFieldError('confirm')
              }}
              placeholder={AUTH_COPY.reset.confirmPasswordPlaceholder}
              secureTextEntry={!showCPw}
              textContentType="newPassword"
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleReset}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.confirm}
            />
          </View>

          <GlassButtonBar testID="reset-submit-bar">
            <AppButton
              testID="reset-submit-btn"
              title={AUTH_COPY.reset.submitButton}
              onPress={handleReset}
              loading={loading}
              disabled={loading}
            />
          </GlassButtonBar>
        </View>
      )}
    </AuthScreenShell>
  )
}

/** Addendum F1: subtitle line-height ~1.7x (14 * 1.7 = 24) and ~14pt optical top gap above title. */
const SUBTITLE_LINE_HEIGHT = Math.round(Typography.bodyMd.fontSize * 1.7)
const HERO_TITLE_EXTRA_TOP_MARGIN = 6

const s = StyleSheet.create({
  hero: {
    alignItems: 'center',
  },
  title: {
    ...RTLText,
    marginTop: HERO_TITLE_EXTRA_TOP_MARGIN,
    fontFamily: Typography.headlineMd.fontFamily,
    fontSize: Typography.headlineMd.fontSize,
    lineHeight: lineHeightFor(Typography.headlineMd.fontSize),
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: SUBTITLE_LINE_HEIGHT,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: Spacing.space2,
  },
  generalError: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'center',
  },
})
