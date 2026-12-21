import { useRef, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { authApi } from '../../src/api/auth'
import { AppButton } from '../../src/components/ui/AppButton'
import { AppInput } from '../../src/components/ui/AppInput'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import { AuthScreenShell } from '../../src/components/auth/AuthScreenShell'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import { buildResetPasswordRoute } from '../../src/components/auth/authRedirect'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../../src/constants/authMessages'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText } from '../../src/constants/rtl'
import { Spacing } from '../../src/constants/spacing'
import { Typography, lineHeightFor } from '../../src/constants/typography'
import { buildForgotPasswordEmail, resolveSafeAuthErrorMessage } from '../../src/utils/authPayloads'
import { AUTH_FIELD_LIMITS, validateForgotPassword } from '../../src/utils/authValidation'

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const submitBarRef = useRef<React.ComponentRef<typeof View>>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async () => {
    if (loading) return
    const cleanEmail = buildForgotPasswordEmail(email)
    const valResult = validateForgotPassword(cleanEmail)
    if (!valResult.isValid) {
      setError(valResult.errors.email || AUTH_VALIDATION_MESSAGES.forgotEmailEmpty)
      return
    }

    setError('')
    setLoading(true)
    try {
      await authApi.forgotPassword(cleanEmail)
      setSuccess(true)
    } catch (e: unknown) {
      setError(resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.genericError))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    const successPinnedFooter = (
      <View style={{ gap: Spacing.space2 }}>
        <GlassButtonBar testID="forgot-success-primary-bar">
          <AppButton
            testID="forgot-success-reset-btn"
            title={AUTH_COPY.forgot.successPrimaryButton}
            onPress={() => router.replace(buildResetPasswordRoute(buildForgotPasswordEmail(email)))}
            icon="key-outline"
          />
        </GlassButtonBar>

        <GlassButtonBar testID="forgot-success-secondary-bar">
          <AppButton
            testID="forgot-success-login-btn"
            title={AUTH_COPY.forgot.successSecondaryButton}
            variant="outline"
            onPress={() => router.replace('/(auth)/login')}
          />
        </GlassButtonBar>
      </View>
    )

    return (
      <AuthScreenShell
        testID="forgot-success-shell"
        topBarTitle={AUTH_COPY.forgot.successTopBarTitle}
        contentAlignment="center"
        pinnedFooter={successPinnedFooter}
      >
        {(metrics) => (
          <View style={{ gap: metrics.sectionGap }}>
            <View style={[s.hero, { gap: metrics.headerGap }]}>
              <AuthLogoDisc
                variant="icon"
                icon="checkmark-circle-outline"
                tone="success"
                size={metrics.iconTileSize}
                testID="forgot-success-disc"
              />
              <Text
                style={s.title}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.forgot.successTitle}
              </Text>
              <Text
                style={s.subtitle}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.forgot.successSubtitlePrefix}
                {'\n'}
                <Text style={s.emailHighlight}>{email}</Text>
              </Text>
            </View>

            <View style={s.infoBox}>
              <Ionicons name="information-circle-outline" size={20} color={Colors.primaryStrong} />
              <Text
                style={s.infoText}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.forgot.successInfo}
              </Text>
            </View>
          </View>
        )}
      </AuthScreenShell>
    )
  }

  const pinnedFooter = (
    <View style={{ gap: Spacing.space2 }}>
      <GlassButtonBar ref={submitBarRef} testID="forgot-submit-bar">
        <AppButton
          testID="forgot-submit-btn"
          title={AUTH_COPY.forgot.submitButton}
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
        />
      </GlassButtonBar>

      <TouchableOpacity
        testID="forgot-login-link"
        style={s.footerBtn}
        onPress={() => router.replace('/(auth)/login')}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`${AUTH_COPY.forgot.footerPrompt} ${AUTH_COPY.forgot.footerAction}`}
      >
        <Text
          style={s.footerText}
          maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
        >
          {AUTH_COPY.forgot.footerPrompt}{' '}
          <Text style={s.footerLink}>{AUTH_COPY.forgot.footerAction}</Text>
        </Text>
      </TouchableOpacity>
    </View>
  )

  return (
    <AuthScreenShell
      testID="forgot-screen-shell"
      topBarTitle={AUTH_COPY.forgot.topBarTitle}
      contentAlignment="center"
      pinnedFooter={pinnedFooter}
      keepVisibleRef={submitBarRef}
    >
      {(metrics) => (
        <View style={{ gap: metrics.sectionGap }}>
          <View style={[s.hero, { gap: metrics.headerGap }]}>
            <AuthLogoDisc
              variant="icon"
              icon="key-outline"
              size={metrics.iconTileSize}
              testID="forgot-logo-disc"
            />
            <Text
              style={s.title}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.forgot.title}
            </Text>
            <Text
              style={s.subtitle}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.forgot.subtitle}
            </Text>
          </View>

          <View style={{ marginTop: metrics.topFieldMargin }}>
            <AppInput
              testID="forgot-email-input"
              label={AUTH_COPY.forgot.emailLabel}
              labelStyle="notched"
              iconRight="mail-outline"
              value={email}
              onChangeText={(v) => {
                setEmail(v)
                if (error) setError('')
              }}
              placeholder={AUTH_COPY.forgot.emailPlaceholder}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={AUTH_FIELD_LIMITS.emailMax}
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={error}
            />
          </View>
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
  emailHighlight: {
    fontFamily: Typography.labelMd.fontFamily,
    color: Colors.primaryStrong,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.space3,
    gap: Spacing.space2,
  },
  infoText: {
    ...RTLText,
    flex: 1,
    fontFamily: Typography.caption.fontFamily,
    fontSize: Typography.caption.fontSize,
    lineHeight: lineHeightFor(Typography.caption.fontSize),
    color: Colors.textMuted,
    textAlign: 'left',
  },
  footerBtn: {
    minHeight: Spacing.touch,
    marginTop: Spacing.space1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  footerLink: {
    fontFamily: Typography.labelMd.fontFamily,
    color: Colors.orangeDeep,
  },
})
