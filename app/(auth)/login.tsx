import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  type TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { authApi } from '../../src/api/auth'
import { AppButton } from '../../src/components/ui/AppButton'
import { AppInput } from '../../src/components/ui/AppInput'
import { GoogleIcon } from '../../src/components/ui/GoogleIcon'
import { TermsConsentCheckbox } from '../../src/components/moderation'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import { AuthScreenShell } from '../../src/components/auth/AuthScreenShell'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import {
  buildRegisterRoute,
  buildVerifyEmailRoute,
  resolvePostAuthTarget,
  toExpoHref,
} from '../../src/components/auth/authRedirect'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../../src/constants/authMessages'
import { BrandColors, Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText } from '../../src/constants/rtl'
import { Shadows } from '../../src/constants/shadows'
import { Spacing } from '../../src/constants/spacing'
import { Typography, lineHeightFor } from '../../src/constants/typography'
import {
  AppleAuthenticationButton,
  AppleAuthenticationButtonStyle,
  AppleAuthenticationButtonType,
  isAppleAuthAvailable,
  signInWithApple,
} from '../../src/services/appleAuth'
import {
  GoogleSignin,
  configureGoogleSignIn,
  isErrorWithCode,
  isGoogleSignInAvailable,
  isSuccessResponse,
  statusCodes,
} from '../../src/services/googleAuth'
import { useAuthStore } from '../../src/store/authStore'
import { useBlockedStore } from '../../src/store/blockedStore'
import { dialogService } from '../../src/store/dialogStore'
import { usePendingVerificationStore } from '../../src/store/pendingVerificationStore'
import { toastService } from '../../src/store/toastStore'
import type { AppleLoginPayload, AuthResponse } from '../../src/types/auth.types'
import {
  buildAppleConsentRetryPayload,
  buildLoginPayload,
  extractAuthHttpError,
  resolveSafeAuthErrorMessage,
} from '../../src/utils/authPayloads'
import { AUTH_FIELD_LIMITS, normalizeEmail, validateLogin } from '../../src/utils/authValidation'
import { logError } from '../../src/utils/safeLog'
import {
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  isAgeConfirmationRequiredError,
  isOAuthConsentRequiredError,
  isTermsRequiredError,
} from '../../src/utils/termsAndContentErrors'
import { notifyTermsConsentRequired } from '../../src/utils/termsConsentFeedback'
import { needsVerification, pickVerificationToken } from '../../src/utils/verificationFlow'

type PendingOAuthConsent =
  | { provider: 'google'; idToken: string }
  | { provider: 'apple'; payload: AppleLoginPayload }

export default function LoginScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>()
  const { setAuth, setGuest } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [appleLoading, setAppleLoading] = useState(false)
  const [appleAvailable, setAppleAvailable] = useState(false)
  const [generalError, setGeneralError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [pendingOAuthConsent, setPendingOAuthConsent] = useState<PendingOAuthConsent | null>(null)
  const [oauthTermsChecked, setOauthTermsChecked] = useState(false)
  const [oauthTermsError, setOauthTermsError] = useState('')
  const [oauthAgeChecked, setOauthAgeChecked] = useState(false)
  const [oauthAgeError, setOauthAgeError] = useState('')
  const [oauthTermsSubmitting, setOauthTermsSubmitting] = useState(false)

  const pwRef = useRef<TextInput>(null)
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const anyLoading = loading || googleLoading || appleLoading

  useEffect(() => {
    let active = true
    configureGoogleSignIn()
    isAppleAuthAvailable().then((available) => {
      if (active) setAppleAvailable(available)
    })
    return () => {
      active = false
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
        redirectTimerRef.current = null
      }
    }
  }, [])

  const schedulePostAuthRedirect = () => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current)
    }
    redirectTimerRef.current = setTimeout(() => {
      redirectTimerRef.current = null
      router.replace(toExpoHref(resolvePostAuthTarget(redirect)))
    }, 100)
  }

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

  const completeAuthNavigation = async (data: AuthResponse, fallbackEmail: string) => {
    if (needsVerification(data)) {
      const targetEmail = data.user?.email || fallbackEmail
      usePendingVerificationStore.getState().setPending({
        email: targetEmail,
        token: pickVerificationToken(data),
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      })
      router.replace(toExpoHref(buildVerifyEmailRoute(targetEmail, redirect)))
      return
    }

    if (data.user && data.accessToken && data.refreshToken) {
      await setAuth(data.user, data.accessToken, data.refreshToken)
      schedulePostAuthRedirect()
    }
  }

  const handleAccountBlockedIfNeeded = (err: unknown): boolean => {
    const { status, code, suspendedUntil } = extractAuthHttpError(err)
    if (status === 403 && (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_SUSPENDED')) {
      useBlockedStore.getState().setBlocked({
        code,
        suspendedUntil,
      })
      router.replace('/(auth)/account-blocked')
      return true
    }
    return false
  }

  const notifyAgeConfirmationRequired = () => {
    toastService.show({
      kind: 'warning',
      title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
    })
    try {
      Promise.resolve(
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
      ).catch(() => {})
    } catch {}
  }

  const handleLogin = async () => {
    if (anyLoading) return
    setGeneralError('')
    const cleanEmail = normalizeEmail(email)
    const result = validateLogin({ email: cleanEmail, password })

    if (!result.isValid) {
      setErrors(result.errors)
      return
    }

    setLoading(true)
    try {
      const res = await authApi.login(buildLoginPayload({ email, password }))
      await completeAuthNavigation(res.data, cleanEmail)
    } catch (e: unknown) {
      if (handleAccountBlockedIfNeeded(e)) return

      logError('Login Error', e)
      const safeMsg = resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.loginFallbackError)

      if (safeMsg.includes('البريد')) {
        setErrors((prev) => ({ ...prev, email: safeMsg }))
      } else if (safeMsg.includes('كلمة المرور')) {
        setErrors((prev) => ({ ...prev, password: safeMsg }))
      } else {
        setGeneralError(safeMsg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    if (anyLoading) return
    setGeneralError('')
    if (!isGoogleSignInAvailable() || !GoogleSignin) {
      dialogService.alert(AUTH_COPY.login.alertTitle, AUTH_COPY.login.googleDevBuildRequired)
      return
    }

    setGoogleLoading(true)
    let googleIdToken: string | null = null
    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
      }
      const response = await GoogleSignin.signIn()
      if (!isSuccessResponse(response)) {
        return
      }

      const idToken = response.data?.idToken
      if (!idToken) {
        throw new Error(AUTH_COPY.login.googleTokenMissing)
      }
      googleIdToken = idToken

      const res = await authApi.loginGoogle(idToken)
      if (res.data.user && res.data.accessToken && res.data.refreshToken) {
        await setAuth(res.data.user, res.data.accessToken, res.data.refreshToken)
        schedulePostAuthRedirect()
      }
    } catch (err: unknown) {
      if (isOAuthConsentRequiredError(err) && googleIdToken) {
        setOauthTermsChecked(false)
        setOauthTermsError('')
        setOauthAgeChecked(false)
        setOauthAgeError('')
        setPendingOAuthConsent({ provider: 'google', idToken: googleIdToken })
        return
      }

      if (handleAccountBlockedIfNeeded(err)) return

      if (isErrorWithCode(err)) {
        const googleCode = (err as { code?: unknown }).code
        if (googleCode === statusCodes.SIGN_IN_CANCELLED || googleCode === statusCodes.IN_PROGRESS) {
          return
        }
        if (googleCode === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          dialogService.alert(AUTH_COPY.login.alertTitle, AUTH_COPY.login.googlePlayUnavailable)
          return
        }
      }

      logError('Google Login Error', err)
      const safeMsg = resolveSafeAuthErrorMessage(err, AUTH_COPY.login.googleFallbackError)
      dialogService.alert(AUTH_COPY.login.loginErrorTitle, safeMsg)
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleAppleLogin = async () => {
    if (anyLoading) return
    setGeneralError('')
    setAppleLoading(true)
    let applePayload: AppleLoginPayload | null = null
    try {
      const payload = await signInWithApple()
      if (!payload) {
        return
      }
      applePayload = payload

      const res = await authApi.loginApple(payload)
      await completeAuthNavigation(res.data, '')
    } catch (err: unknown) {
      if (isOAuthConsentRequiredError(err) && applePayload) {
        setOauthTermsChecked(false)
        setOauthTermsError('')
        setOauthAgeChecked(false)
        setOauthAgeError('')
        setPendingOAuthConsent({ provider: 'apple', payload: applePayload })
        return
      }

      if (handleAccountBlockedIfNeeded(err)) return

      const { status, code } = extractAuthHttpError(err)
      if (status === 400 && code === 'APPLE_EMAIL_REQUIRED') {
        dialogService.alert(
          AUTH_COPY.login.appleEmailRequiredTitle,
          AUTH_COPY.login.appleEmailRequiredBody
        )
        return
      }

      if (status === 409 && code === 'ACCOUNT_LINK_REQUIRED') {
        dialogService.alert(
          AUTH_COPY.login.appleLinkRequiredTitle,
          AUTH_COPY.login.appleLinkRequiredBody
        )
        return
      }

      if (status === 503) {
        dialogService.alert(
          AUTH_COPY.login.appleUnavailableTitle,
          AUTH_COPY.login.appleUnavailableBody
        )
        return
      }

      if (status === 401) {
        dialogService.alert(AUTH_COPY.login.loginErrorTitle, AUTH_COPY.login.appleFallbackError)
        return
      }

      logError('Apple Login Error', err)
      dialogService.alert(AUTH_COPY.login.loginErrorTitle, AUTH_COPY.login.appleFallbackError)
    } finally {
      setAppleLoading(false)
    }
  }

  const handleCancelOAuthTerms = () => {
    if (oauthTermsSubmitting) return
    setPendingOAuthConsent(null)
    setOauthTermsChecked(false)
    setOauthTermsError('')
    setOauthAgeChecked(false)
    setOauthAgeError('')
  }

  const handleConfirmOAuthTerms = async () => {
    if (!pendingOAuthConsent || oauthTermsSubmitting) return
    if (!oauthTermsChecked || !oauthAgeChecked) {
      if (!oauthTermsChecked) {
        setOauthTermsError(TERMS_REQUIRED_MESSAGE_AR)
      }
      if (!oauthAgeChecked) {
        setOauthAgeError(AGE_CONFIRMATION_REQUIRED_MESSAGE_AR)
      }
      if (!oauthTermsChecked) {
        notifyTermsConsentRequired()
      } else {
        notifyAgeConfirmationRequired()
      }
      return
    }

    setOauthTermsError('')
    setOauthAgeError('')
    setOauthTermsSubmitting(true)
    try {
      const res =
        pendingOAuthConsent.provider === 'google'
          ? await authApi.loginGoogle(pendingOAuthConsent.idToken, true, true)
          : await authApi.loginApple(buildAppleConsentRetryPayload(pendingOAuthConsent.payload))

      setPendingOAuthConsent(null)
      setOauthTermsChecked(false)
      setOauthAgeChecked(false)

      await completeAuthNavigation(res.data, '')
    } catch (err: unknown) {
      if (isTermsRequiredError(err)) {
        setOauthTermsError(TERMS_REQUIRED_MESSAGE_AR)
      } else if (isAgeConfirmationRequiredError(err)) {
        setOauthAgeError(AGE_CONFIRMATION_REQUIRED_MESSAGE_AR)
      } else {
        logError('OAuth Terms Confirm Error', err)
        setOauthTermsError(AUTH_VALIDATION_MESSAGES.oauthConfirmFallbackError)
      }
    } finally {
      setOauthTermsSubmitting(false)
    }
  }

  const showApple = Platform.OS === 'ios' && appleAvailable

  const pinnedFooter = (
    <TouchableOpacity
      testID="login-register-link"
      style={s.footerBtn}
      onPress={() => router.push(toExpoHref(buildRegisterRoute(redirect)))}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${AUTH_COPY.login.footerPrompt} ${AUTH_COPY.login.footerAction}`}
    >
      <Text
        style={s.footerTxt}
        maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
      >
        {AUTH_COPY.login.footerPrompt}{' '}
        <Text style={s.footerLink}>{AUTH_COPY.login.footerAction}</Text>
      </Text>
    </TouchableOpacity>
  )

  return (
    <AuthScreenShell
      testID="login-screen-shell"
      contentAlignment="top"
      pinnedFooter={pinnedFooter}
    >
      {(metrics) => (
        <View
          style={[
            s.body,
            {
              gap: metrics.sectionGap,
              paddingTop: metrics.sizeClass === 'tall' ? Spacing.space4 : Spacing.space1,
            },
          ]}
        >
          {/* Logo Disc + Title */}
          <View style={[s.hero, { gap: metrics.headerGap }]}>
            <AuthLogoDisc
              variant="logo"
              size={metrics.logoDiscSize}
              imageSize={metrics.logoImageSize}
              accessibilityLabel={AUTH_COPY.common.brandName}
              testID="login-logo-disc"
            />
            <Text
              style={s.title}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.login.title}
            </Text>
            <Text
              style={s.subtitle}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.login.subtitle}
            </Text>
          </View>

          {generalError ? (
            <Text
              testID="login-general-error"
              style={s.generalError}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {generalError}
            </Text>
          ) : null}

          {/* Inputs */}
          <View style={{ gap: metrics.fieldGap, marginTop: metrics.topFieldMargin }}>
            <AppInput
              testID="login-email-input"
              label={AUTH_COPY.login.emailLabel}
              labelStyle="notched"
              labelBackground={Colors.surfaceAlt}
              iconRight="mail-outline"
              value={email}
              onChangeText={(v) => {
                setEmail(v)
                clearFieldError('email')
              }}
              placeholder={AUTH_COPY.login.emailPlaceholder}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={AUTH_FIELD_LIMITS.emailMax}
              editable={!anyLoading}
              returnKeyType="next"
              onSubmitEditing={() => pwRef.current?.focus()}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.email}
            />

            <AppInput
              ref={pwRef}
              testID="login-password-input"
              label={AUTH_COPY.login.passwordLabel}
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
              placeholder={AUTH_COPY.login.passwordPlaceholder}
              secureTextEntry={!showPw}
              textContentType="password"
              autoComplete="password"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!anyLoading}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              error={errors.password}
            />

            <TouchableOpacity
              testID="login-forgot-link"
              onPress={() => router.push('/(auth)/forgot-password')}
              activeOpacity={0.7}
              style={s.forgotBtn}
              accessibilityRole="button"
              accessibilityLabel={AUTH_COPY.login.forgotLink}
            >
              <Text
                style={s.forgotTxt}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.login.forgotLink}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Actions — Addendum F5: ~12pt vertical spacing between glass bars, ~18pt above / 12pt below divider */}
          <View style={s.actionsStack}>
            <GlassButtonBar testID="login-submit-bar">
              <AppButton
                testID="login-submit-btn"
                title={AUTH_COPY.login.submitButton}
                onPress={handleLogin}
                loading={loading}
                disabled={anyLoading}
                icon="arrow-back-outline"
              />
            </GlassButtonBar>

            <View style={s.divider}>
              <View style={s.dividerLine} />
              <Text
                style={s.dividerTxt}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.login.divider}
              </Text>
              <View style={s.dividerLine} />
            </View>

            {/* Social login: native Apple (iOS only, stacked above Google so Apple system text never clips at 375pt) */}
            <View style={{ gap: Spacing.space3 }}>
              {showApple ? (
                <GlassButtonBar testID="login-apple-bar">
                  {appleLoading ? (
                    <View style={s.appleLoadingBox}>
                      <ActivityIndicator size="small" color={Colors.shadowBlack} />
                    </View>
                  ) : (
                    <AppleAuthenticationButton
                      buttonType={AppleAuthenticationButtonType.CONTINUE}
                      buttonStyle={AppleAuthenticationButtonStyle.BLACK}
                      cornerRadius={Radius.md}
                      style={s.appleBtn}
                      onPress={handleAppleLogin}
                    />
                  )}
                </GlassButtonBar>
              ) : null}

              <GlassButtonBar testID="login-google-bar">
                <TouchableOpacity
                  testID="login-google-btn"
                  style={s.googleBtn}
                  onPress={handleGoogleLogin}
                  disabled={anyLoading}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={AUTH_COPY.login.googleButton}
                >
                  {googleLoading ? (
                    <ActivityIndicator size="small" color={BrandColors.googleText} />
                  ) : (
                    <>
                      <GoogleIcon size={18} />
                      <Text
                        style={s.googleBtnTxt}
                        numberOfLines={1}
                        maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                      >
                        {AUTH_COPY.login.googleButton}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </GlassButtonBar>
            </View>

            {/* Continue as Guest */}
            <GlassButtonBar testID="login-guest-bar">
              <AppButton
                testID="login-guest-btn"
                title={AUTH_COPY.login.guestButton}
                variant="outline"
                icon="arrow-back-outline"
                style={s.guestBtn}
                textStyle={s.guestBtnTxt}
                onPress={() => {
                  setGuest(true)
                  router.replace('/(tabs)')
                }}
              />
            </GlassButtonBar>
          </View>

          {/* OAuth New-Account Terms & Age Confirmation Modal */}
          <Modal
            visible={pendingOAuthConsent !== null}
            transparent
            animationType="fade"
            onRequestClose={handleCancelOAuthTerms}
          >
            <View style={s.oauthModalOverlay} testID="oauth-terms-modal">
              <View style={s.oauthModalCard}>
                <Text
                  style={s.oauthModalTitle}
                  maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                >
                  {AUTH_COPY.login.oauthModalTitle}
                </Text>
                <Text
                  style={s.oauthModalDesc}
                  maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                >
                  {AUTH_COPY.login.oauthModalDesc}
                </Text>

                <TermsConsentCheckbox
                  checked={oauthTermsChecked}
                  onToggle={() => {
                    setOauthTermsChecked((v) => !v)
                    if (oauthTermsError) setOauthTermsError('')
                  }}
                  error={oauthTermsError || undefined}
                  disabled={oauthTermsSubmitting}
                  testIDPrefix="oauth-terms"
                />

                <View style={s.consentWrapper} testID="oauth-age-wrapper">
                  <TouchableOpacity
                    style={[s.consentRow, oauthAgeError ? s.consentRowError : null]}
                    onPress={() => {
                      setOauthAgeChecked((v) => !v)
                      if (oauthAgeError) setOauthAgeError('')
                    }}
                    disabled={oauthTermsSubmitting}
                    activeOpacity={0.75}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: oauthAgeChecked, disabled: oauthTermsSubmitting }}
                    accessibilityLabel={AUTH_COPY.register.ageCheckboxLabel}
                    testID="oauth-age-checkbox"
                  >
                    <View style={s.consentCheckboxTouch}>
                      <View
                        style={[
                          s.consentBox,
                          oauthAgeChecked ? s.consentBoxChecked : null,
                          oauthAgeError && !oauthAgeChecked ? s.consentBoxError : null,
                        ]}
                      >
                        {oauthAgeChecked ? (
                          <Ionicons name="checkmark" size={16} color={Colors.white} />
                        ) : null}
                      </View>
                    </View>
                    <View style={s.consentLabelBlock}>
                      <Text
                        style={s.consentLabelText}
                        maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                      >
                        {AUTH_COPY.register.ageCheckboxLabel}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  {oauthAgeError ? (
                    <Text
                      style={s.consentErrorText}
                      accessibilityRole="alert"
                      accessibilityLiveRegion="polite"
                      testID="oauth-age-error"
                      maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                    >
                      {oauthAgeError}
                    </Text>
                  ) : null}
                </View>

                <GlassButtonBar testID="oauth-terms-confirm-bar">
                  <AppButton
                    title={AUTH_COPY.login.oauthModalConfirmButton}
                    onPress={handleConfirmOAuthTerms}
                    loading={oauthTermsSubmitting}
                    visuallyDisabled={!oauthTermsChecked || !oauthAgeChecked}
                    testID="oauth-terms-confirm-btn"
                  />
                </GlassButtonBar>

                <TouchableOpacity
                  style={s.oauthCancelBtn}
                  onPress={handleCancelOAuthTerms}
                  disabled={oauthTermsSubmitting}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={AUTH_COPY.common.cancel}
                  testID="oauth-terms-cancel"
                >
                  <Text
                    style={s.oauthCancelText}
                    maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                  >
                    {AUTH_COPY.common.cancel}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      )}
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  body: {
    width: '100%',
  },
  hero: {
    alignItems: 'center',
  },
  title: {
    ...RTLText,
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
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  generalError: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'center',
  },
  forgotBtn: {
    alignSelf: 'flex-start',
    minHeight: Spacing.touch,
    justifyContent: 'center',
    marginTop: -Spacing.space2,
  },
  forgotTxt: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.orangeDeep,
    textAlign: 'left',
  },
  actionsStack: {
    gap: Spacing.space3,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    marginTop: Spacing.space1,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerTxt: {
    ...RTLText,
    fontFamily: Typography.caption.fontFamily,
    fontSize: Typography.caption.fontSize,
    lineHeight: lineHeightFor(Typography.caption.fontSize),
    color: Colors.textMuted,
  },
  appleBtn: {
    width: '100%',
    height: Spacing.touch,
  },
  appleLoadingBox: {
    width: '100%',
    height: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.gray100Surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: Spacing.touch,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: BrandColors.googleBorder,
    paddingHorizontal: Spacing.space3,
    gap: Spacing.space2,
  },
  googleBtnTxt: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: BrandColors.googleText,
  },
  guestBtn: {
    height: Spacing.touch,
    backgroundColor: Colors.paleMint,
    borderColor: Colors.primaryBorderLight,
    paddingHorizontal: Spacing.space3,
  },
  guestBtnTxt: {
    fontFamily: Typography.labelMd.fontFamily,
    color: Colors.primaryStrong,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
  },
  footerBtn: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerTxt: {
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
  oauthModalOverlay: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
  },
  oauthModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.space5,
    gap: Spacing.space3,
    ...Shadows.card2,
  },
  oauthModalTitle: {
    ...RTLText,
    fontFamily: Typography.titleMd.fontFamily,
    fontSize: Typography.titleMd.fontSize,
    lineHeight: lineHeightFor(Typography.titleMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  oauthModalDesc: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'left',
  },
  oauthCancelBtn: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oauthCancelText: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
  },
  consentWrapper: {
    gap: Spacing.space1,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space2,
    paddingVertical: Spacing.space2,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
  },
  consentRowError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  consentCheckboxTouch: {
    minWidth: Spacing.touch,
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentBox: {
    width: 22,
    height: 22,
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: Colors.slateMuted,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentBoxChecked: {
    borderColor: Colors.primaryStrong,
    backgroundColor: Colors.primaryStrong,
  },
  consentBoxError: {
    borderColor: Colors.error,
  },
  consentLabelBlock: {
    flex: 1,
  },
  consentLabelText: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.text,
    textAlign: 'left',
  },
  consentErrorText: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'left',
    paddingHorizontal: Spacing.space1,
  },
})
