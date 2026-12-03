import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { authApi } from '../../src/api/auth'
import { AppButton } from '../../src/components/ui/AppButton'
import { AppInput } from '../../src/components/ui/AppInput'
import { GovernorateWilayaSelect } from '../../src/components/ui/GovernorateWilayaSelect'
import { TermsConsentCheckbox } from '../../src/components/moderation'
import { AuthScreenShell } from '../../src/components/auth/AuthScreenShell'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import {
  buildVerifyEmailRoute,
  resolvePostAuthTarget,
  toExpoHref,
} from '../../src/components/auth/authRedirect'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../../src/constants/authMessages'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText, RTLTextInput } from '../../src/constants/rtl'
import { Spacing } from '../../src/constants/spacing'
import { Typography, lineHeightFor } from '../../src/constants/typography'
import { useAuthStore } from '../../src/store/authStore'
import { usePendingVerificationStore } from '../../src/store/pendingVerificationStore'
import { toastService } from '../../src/store/toastStore'
import {
  buildRegisterPayload,
  extractAuthHttpError,
  resolveSafeAuthErrorMessage,
} from '../../src/utils/authPayloads'
import { AUTH_FIELD_LIMITS, normalizeEmail, validateRegister } from '../../src/utils/authValidation'
import { logError } from '../../src/utils/safeLog'
import {
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  CONTENT_BLOCKED_FIELD_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  extractContentBlockedInfo,
  isAgeConfirmationRequiredError,
  isTermsRequiredError,
} from '../../src/utils/termsAndContentErrors'
import { notifyTermsConsentRequired } from '../../src/utils/termsConsentFeedback'
import { needsVerification, pickVerificationToken } from '../../src/utils/verificationFlow'

const PHONE_INPUT_HEIGHT = 50
const PHONE_INPUT_LINE_HEIGHT = 32
const PHONE_NOTCH_TOP_OFFSET = -9
/** Addendum F2: notched field horizontal inset (14pt), leading outline icon (20pt), 10pt internal gap -> 44pt start padding. */
const PHONE_HORIZONTAL_PADDING = 14
const PHONE_LEADING_ICON_SIZE = 20
const PHONE_ICON_START_PADDING = 44

export default function RegisterScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>()
  const { setAuth } = useAuthStore()

  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [governorateId, setGovernorateId] = useState<number | null>(null)
  const [wilayaId, setWilayaId] = useState<number | null>(null)
  const [govLabel, setGovLabel] = useState('')
  const [wilayaLabel, setWilayaLabel] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showCPw, setShowCPw] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [phoneFocused, setPhoneFocused] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generalError, setGeneralError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const usernameRef = useRef<TextInput>(null)
  const emailRef = useRef<TextInput>(null)
  const phoneRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)
  const confirmPasswordRef = useRef<TextInput>(null)
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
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

  const handleRegister = async () => {
    if (loading) return
    setGeneralError('')

    const cleanEmail = normalizeEmail(email)
    const valResult = validateRegister({
      displayName,
      username,
      email: cleanEmail,
      phone,
      password,
      confirmPassword,
    })

    const nextErrors: Record<string, string> = { ...valResult.errors }
    if (!acceptTerms) {
      nextErrors.terms = TERMS_REQUIRED_MESSAGE_AR
    }
    if (!ageConfirmed) {
      nextErrors.age = AGE_CONFIRMATION_REQUIRED_MESSAGE_AR
    }
    if (!acceptTerms) {
      notifyTermsConsentRequired()
    } else if (!ageConfirmed) {
      notifyAgeConfirmationRequired()
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setLoading(true)
    try {
      const res = await authApi.register(
        buildRegisterPayload({
          displayName,
          username,
          email,
          phone,
          govLabel,
          wilayaLabel,
          governorateId,
          wilayaId,
          password,
        })
      )
      if (needsVerification(res.data)) {
        usePendingVerificationStore.getState().setPending({
          email: cleanEmail,
          token: pickVerificationToken(res.data),
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        })
        router.replace(toExpoHref(buildVerifyEmailRoute(cleanEmail, redirect)))
        return
      }

      if (res.data.user && res.data.accessToken && res.data.refreshToken) {
        await setAuth(res.data.user, res.data.accessToken, res.data.refreshToken)
        schedulePostAuthRedirect()
      }
    } catch (e: unknown) {
      if (isTermsRequiredError(e)) {
        setErrors((prev) => ({ ...prev, terms: TERMS_REQUIRED_MESSAGE_AR }))
        return
      }
      if (isAgeConfirmationRequiredError(e)) {
        setErrors((prev) => ({ ...prev, age: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR }))
        return
      }

      const contentBlocked = extractContentBlockedInfo(e)
      if (contentBlocked.isContentBlocked) {
        const mapped: Record<string, string> = {}
        if (contentBlocked.fieldErrors.displayName) {
          mapped.displayName = contentBlocked.fieldErrors.displayName
        }
        if (contentBlocked.fieldErrors.username) {
          mapped.username = contentBlocked.fieldErrors.username
        }
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }))
        } else {
          setGeneralError(contentBlocked.topLevelMessage || CONTENT_BLOCKED_FIELD_MESSAGE_AR)
        }
        return
      }

      logError('Register Error', e)
      const { rawServerMessage } = extractAuthHttpError(e)
      const safeMsg = resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.genericError)
      const lowerRaw = (rawServerMessage ?? '').toLowerCase()

      if (safeMsg.includes('البريد') || lowerRaw.includes('email')) {
        setErrors((prev) => ({ ...prev, email: safeMsg }))
      } else if (safeMsg.includes('المستخدم') || lowerRaw.includes('username')) {
        setErrors((prev) => ({ ...prev, username: safeMsg }))
      } else if (safeMsg.includes('الهاتف') || lowerRaw.includes('phone')) {
        setErrors((prev) => ({ ...prev, phone: safeMsg }))
      } else if (safeMsg.includes('كلمة المرور') || lowerRaw.includes('password')) {
        setErrors((prev) => ({ ...prev, password: safeMsg }))
      } else {
        setGeneralError(safeMsg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmSubmit = () => {
    const cleanEmail = normalizeEmail(email)
    const valResult = validateRegister({
      displayName,
      username,
      email: cleanEmail,
      phone,
      password,
      confirmPassword,
    })
    if (valResult.isValid && acceptTerms && ageConfirmed) {
      void handleRegister()
    }
  }

  return (
    <AuthScreenShell
      testID="register-screen-shell"
      topBarTitle={AUTH_COPY.register.topBarTitle}
      contentAlignment="top"
      stickyFooter={
        <AppButton
          title={AUTH_COPY.register.submitButton}
          onPress={handleRegister}
          loading={loading}
          visuallyDisabled={!acceptTerms || !ageConfirmed}
          testID="register-submit-btn"
        />
      }
    >
      {(metrics) => (
        <View style={{ gap: metrics.fieldGap, marginTop: metrics.topFieldMargin }}>
          {generalError ? (
            <Text
              testID="register-general-error"
              style={s.generalError}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {generalError}
            </Text>
          ) : null}

          <AppInput
            testID="register-name-input"
            label={AUTH_COPY.register.displayNameLabel}
            labelStyle="notched"
            labelBackground={Colors.surfaceAlt}
            iconRight="person-outline"
            value={displayName}
            onChangeText={(v) => {
              setDisplayName(v)
              clearFieldError('displayName')
            }}
            placeholder={AUTH_COPY.register.displayNamePlaceholder}
            textContentType="name"
            autoComplete="name"
            maxLength={AUTH_FIELD_LIMITS.displayNameMax}
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() => usernameRef.current?.focus()}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            error={errors.displayName}
          />

          <AppInput
            ref={usernameRef}
            testID="register-username-input"
            label={AUTH_COPY.register.usernameLabel}
            labelStyle="notched"
            labelBackground={Colors.surfaceAlt}
            iconRight="at-outline"
            value={username}
            onChangeText={(v) => {
              setUsername(v)
              clearFieldError('username')
            }}
            placeholder={AUTH_COPY.register.usernamePlaceholder}
            textContentType="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={AUTH_FIELD_LIMITS.usernameMax}
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            error={errors.username}
          />

          <AppInput
            ref={emailRef}
            testID="register-email-input"
            label={AUTH_COPY.register.emailLabel}
            labelStyle="notched"
            labelBackground={Colors.surfaceAlt}
            iconRight="mail-outline"
            value={email}
            onChangeText={(v) => {
              setEmail(v)
              clearFieldError('email')
            }}
            placeholder={AUTH_COPY.register.emailPlaceholder}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={AUTH_FIELD_LIMITS.emailMax}
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            error={errors.email}
          />

          {/* Notched Phone Input with +968 prefix */}
          <View style={s.phoneContainer}>
            <View style={s.notchedWrap}>
              <View
                style={[
                  s.phoneWrap,
                  phoneFocused && s.phoneWrapFocused,
                  errors.phone ? s.phoneWrapError : null,
                ]}
              >
                <View style={s.phoneIconStart}>
                  <Ionicons
                    name="call-outline"
                    size={PHONE_LEADING_ICON_SIZE}
                    color={
                      errors.phone
                        ? Colors.error
                        : phoneFocused
                        ? Colors.primaryStrong
                        : Colors.textMuted
                    }
                  />
                </View>

                <TextInput
                  ref={phoneRef}
                  testID="register-phone-input"
                  style={s.phoneInput}
                  value={phone}
                  onChangeText={(v) => {
                    setPhone(v)
                    clearFieldError('phone')
                  }}
                  placeholder={AUTH_COPY.register.phonePlaceholder}
                  placeholderTextColor={Colors.placeholder}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  maxLength={AUTH_FIELD_LIMITS.phoneOmaniLength}
                  editable={!loading}
                  returnKeyType="next"
                  onFocus={() => setPhoneFocused(true)}
                  onBlur={() => setPhoneFocused(false)}
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  accessibilityLabel={AUTH_COPY.register.phoneLabel}
                  maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                />

                <View style={s.phonePrefix}>
                  <Text
                    style={s.phonePrefixTxt}
                    maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                  >
                    {AUTH_COPY.register.phonePrefix}
                  </Text>
                </View>
              </View>

              <Text
                pointerEvents="none"
                testID="register-phone-notched-label"
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                style={[s.phoneNotchedLabel, errors.phone ? s.phoneNotchedLabelError : null]}
              >
                {AUTH_COPY.register.phoneLabel}
              </Text>
            </View>
            {errors.phone ? (
              <Text
                testID="register-phone-error"
                style={s.fieldErrorTxt}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {errors.phone}
              </Text>
            ) : null}
          </View>

          {/* Governorate & Wilayat (reuses existing GovernorateWilayaSelect without forking data logic) */}
          <GovernorateWilayaSelect
            governorateId={governorateId}
            wilayaId={wilayaId}
            govLabelText={AUTH_COPY.register.governorateLabel}
            cityLabelText={AUTH_COPY.register.wilayaLabel}
            onLocationChange={(gId, wId, gName, wName) => {
              setGovernorateId(gId)
              setWilayaId(wId)
              setGovLabel(gName)
              setWilayaLabel(wName)
            }}
            showCity={true}
          />

          <AppInput
            ref={passwordRef}
            testID="register-password-input"
            label={AUTH_COPY.register.passwordLabel}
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
            placeholder={AUTH_COPY.register.passwordPlaceholder}
            secureTextEntry={!showPw}
            textContentType="newPassword"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            returnKeyType="next"
            onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            error={errors.password}
          />

          <AppInput
            ref={confirmPasswordRef}
            testID="register-confirm-input"
            label={AUTH_COPY.register.confirmPasswordLabel}
            labelStyle="notched"
            labelBackground={Colors.surfaceAlt}
            iconRight="lock-closed-outline"
            iconLeft={showCPw ? 'eye' : 'eye-off'}
            onIconLeftPress={() => setShowCPw((v) => !v)}
            iconLeftAccessibilityLabel={
              showCPw ? AUTH_COPY.common.hidePasswordLabel : AUTH_COPY.common.showPasswordLabel
            }
            value={confirmPassword}
            onChangeText={(v) => {
              setConfirmPassword(v)
              clearFieldError('confirmPassword')
            }}
            placeholder={AUTH_COPY.register.confirmPasswordPlaceholder}
            secureTextEntry={!showCPw}
            textContentType="newPassword"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            returnKeyType="done"
            onSubmitEditing={handleConfirmSubmit}
            maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            error={errors.confirmPassword}
          />

          {/* 18+ Age Confirmation Checkbox (above Terms per approved register design) */}
          <View style={s.consentWrapper} testID="register-age-wrapper">
            <TouchableOpacity
              style={[s.consentRow, errors.age ? s.consentRowError : null]}
              onPress={() => {
                setAgeConfirmed((v) => !v)
                clearFieldError('age')
              }}
              disabled={loading}
              activeOpacity={0.75}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ageConfirmed, disabled: loading }}
              accessibilityLabel={AUTH_COPY.register.ageCheckboxLabel}
              testID="register-age-checkbox"
            >
              <View style={s.consentCheckboxTouch}>
                <View
                  style={[
                    s.consentBox,
                    ageConfirmed ? s.consentBoxChecked : null,
                    errors.age && !ageConfirmed ? s.consentBoxError : null,
                  ]}
                >
                  {ageConfirmed ? <Ionicons name="checkmark" size={16} color={Colors.white} /> : null}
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
            {errors.age ? (
              <Text
                style={s.consentErrorText}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                testID="register-age-error"
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {errors.age}
              </Text>
            ) : null}
          </View>

          <TermsConsentCheckbox
            checked={acceptTerms}
            onToggle={() => {
              setAcceptTerms((v) => !v)
              clearFieldError('terms')
            }}
            error={errors.terms}
            disabled={loading}
            testIDPrefix="register-terms"
          />
        </View>
      )}
    </AuthScreenShell>
  )
}

const s = StyleSheet.create({
  generalError: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'center',
  },
  phoneContainer: {
    gap: Spacing.space1,
    width: '100%',
  },
  notchedWrap: {
    position: 'relative',
    width: '100%',
  },
  phoneWrap: {
    height: PHONE_INPUT_HEIGHT,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  phoneWrapFocused: {
    borderColor: Colors.primary,
  },
  phoneWrapError: {
    borderColor: Colors.error,
    backgroundColor: Colors.dangerBg,
  },
  phoneIconStart: {
    position: 'absolute',
    start: PHONE_HORIZONTAL_PADDING,
    top: 0,
    bottom: 0,
    width: PHONE_LEADING_ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneInput: {
    ...RTLTextInput,
    flex: 1,
    height: PHONE_INPUT_HEIGHT,
    paddingStart: PHONE_ICON_START_PADDING,
    paddingEnd: 80,
    paddingVertical: Platform.OS === 'ios' ? 6 : 2,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: PHONE_INPUT_LINE_HEIGHT,
    color: Colors.text,
    textAlignVertical: 'center',
  },
  phonePrefix: {
    position: 'absolute',
    end: 0,
    top: 0,
    bottom: 0,
    paddingHorizontal: Spacing.space3,
    backgroundColor: Colors.surfaceAlt,
    borderStartWidth: 1,
    borderStartColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phonePrefixTxt: {
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
  },
  phoneNotchedLabel: {
    ...RTLText,
    position: 'absolute',
    top: PHONE_NOTCH_TOP_OFFSET,
    start: Spacing.space3,
    zIndex: 2,
    paddingHorizontal: Spacing.space1,
    backgroundColor: Colors.surfaceAlt,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  phoneNotchedLabelError: {
    color: Colors.error,
  },
  fieldErrorTxt: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.labelMd.fontSize,
    lineHeight: lineHeightFor(Typography.labelMd.fontSize),
    color: Colors.error,
    textAlign: 'left',
    marginTop: 2,
    marginStart: 2,
  },
  consentWrapper: {
    gap: Spacing.space1,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space2,
    paddingVertical: Spacing.space1,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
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
