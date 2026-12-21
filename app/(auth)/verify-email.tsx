import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { authApi } from '../../src/api/auth'
import { AppButton } from '../../src/components/ui/AppButton'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import { AuthScreenShell } from '../../src/components/auth/AuthScreenShell'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import { OtpCodeInput } from '../../src/components/auth/OtpCodeInput'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import { resolvePostAuthTarget, toExpoHref } from '../../src/components/auth/authRedirect'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../../src/constants/authMessages'
import { Colors } from '../../src/constants/colors'
import { RTLText } from '../../src/constants/rtl'
import { Spacing } from '../../src/constants/spacing'
import { Typography, lineHeightFor } from '../../src/constants/typography'
import { useAuthStore } from '../../src/store/authStore'
import { useBlockedStore } from '../../src/store/blockedStore'
import { dialogService } from '../../src/store/dialogStore'
import { usePendingVerificationStore } from '../../src/store/pendingVerificationStore'
import {
  buildVerifyEmailCode,
  extractAuthHttpError,
  resolveSafeAuthErrorMessage,
} from '../../src/utils/authPayloads'
import { AUTH_FIELD_LIMITS, validateOtp } from '../../src/utils/authValidation'
import { resolveVerifiedSession } from '../../src/utils/verificationFlow'

const OTP_LENGTH = AUTH_FIELD_LIMITS.otpLength
const RESEND_COOLDOWN_SECONDS = 45

export default function VerifyEmailScreen() {
  const { email, redirect } = useLocalSearchParams<{ email?: string; redirect?: string }>()
  const { setAuth } = useAuthStore()
  const { pending, clear } = usePendingVerificationStore()

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [timer, setTimer] = useState(RESEND_COOLDOWN_SECONDS)
  const [canResend, setCanResend] = useState(false)

  const doneRef = useRef(false)
  const submitBarRef = useRef<React.ComponentRef<typeof View>>(null)

  useEffect(() => {
    if (!pending && !doneRef.current) {
      router.replace('/(auth)/login')
    }
  }, [pending])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true)
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true)
      return
    }
    const t = setTimeout(() => setTimer((v) => v - 1), 1000)
    return () => clearTimeout(t)
  }, [timer])

  const handleVerify = async () => {
    if (loading) return
    const code = buildVerifyEmailCode(otp)
    const valResult = validateOtp(code)
    if (!valResult.isValid) {
      setError(valResult.errors.code || valResult.errors.otp || AUTH_VALIDATION_MESSAGES.codeInvalid)
      return
    }

    if (!pending) {
      router.replace('/(auth)/login')
      return
    }

    setError('')
    setLoading(true)
    try {
      const res = await authApi.verifyEmail(code, pending.token)
      const session = resolveVerifiedSession(res.data, pending)
      if (session) {
        await setAuth(session.user, session.accessToken, session.refreshToken)
        doneRef.current = true
        clear()
        router.replace(toExpoHref(resolvePostAuthTarget(redirect)))
      } else {
        doneRef.current = true
        clear()
        dialogService.alert(AUTH_COPY.verify.verifiedAlertTitle, AUTH_COPY.verify.verifiedAlertBody)
        router.replace('/(auth)/login')
      }
    } catch (e: unknown) {
      const { status, code: errCode, suspendedUntil } = extractAuthHttpError(e)
      if (status === 403 && (errCode === 'ACCOUNT_BANNED' || errCode === 'ACCOUNT_SUSPENDED')) {
        doneRef.current = true
        clear()
        useBlockedStore.getState().setBlocked({
          code: errCode,
          suspendedUntil,
        })
        router.replace('/(auth)/account-blocked')
        return
      }

      setError(resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.verifyFallbackError))
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!canResend || resendLoading) return
    if (!pending) {
      router.replace('/(auth)/login')
      return
    }
    setResendLoading(true)
    try {
      await authApi.resendVerification(pending.token)
      setCanResend(false)
      setTimer(RESEND_COOLDOWN_SECONDS)
      setError('')
    } catch (e: unknown) {
      const { status, code: errCode, suspendedUntil } = extractAuthHttpError(e)
      if (status === 403 && (errCode === 'ACCOUNT_BANNED' || errCode === 'ACCOUNT_SUSPENDED')) {
        doneRef.current = true
        clear()
        useBlockedStore.getState().setBlocked({
          code: errCode,
          suspendedUntil,
        })
        router.replace('/(auth)/account-blocked')
        return
      }

      setError(resolveSafeAuthErrorMessage(e, AUTH_VALIDATION_MESSAGES.resendFallbackError))
    } finally {
      setResendLoading(false)
    }
  }

  const handleChangeEmail = () => {
    doneRef.current = true
    clear()
    router.replace('/(auth)/register')
  }

  const timerStr = `${String(Math.floor(timer / 60)).padStart(2, '0')}:${String(timer % 60).padStart(2, '0')}`
  const displayEmail = pending?.email || email

  const pinnedFooter = (
    <View style={{ gap: Spacing.space2 }}>
      <GlassButtonBar ref={submitBarRef} testID="verify-submit-bar">
        <AppButton
          testID="verify-submit-btn"
          title={AUTH_COPY.verify.submitButton}
          onPress={handleVerify}
          loading={loading}
          disabled={loading}
        />
      </GlassButtonBar>

      <TouchableOpacity
        testID="verify-change-email-btn"
        style={s.changeEmailTouch}
        onPress={handleChangeEmail}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={AUTH_COPY.verify.changeEmail}
      >
        <Text
          style={s.changeEmailTxt}
          maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
        >
          {AUTH_COPY.verify.changeEmail}
        </Text>
      </TouchableOpacity>
    </View>
  )

  return (
    <AuthScreenShell
      testID="verify-screen-shell"
      topBarTitle={AUTH_COPY.verify.topBarTitle}
      onBackPress={handleChangeEmail}
      contentAlignment="center"
      keyboardDismissMode="none"
      pinnedFooter={pinnedFooter}
      keepVisibleRef={submitBarRef}
    >
      {(metrics) => (
        <View style={{ gap: metrics.sectionGap }}>
          <View style={[s.hero, { gap: metrics.headerGap }]}>
            <AuthLogoDisc
              variant="icon"
              icon="mail-open-outline"
              size={metrics.iconTileSize}
              testID="verify-logo-disc"
            />
            <Text
              style={s.title}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.verify.title}
            </Text>
            <Text
              style={s.subtitle}
              maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
            >
              {AUTH_COPY.verify.subtitle}
            </Text>
            {displayEmail ? (
              <Text
                style={s.emailHighlight}
                numberOfLines={1}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {displayEmail}
              </Text>
            ) : null}
          </View>

          <OtpCodeInput
            digits={otp}
            onChangeDigits={(next) => {
              setOtp(next)
              if (error) setError('')
            }}
            error={error}
            disabled={loading}
            testIDPrefix="verify-otp"
            accessibilityPrefix={AUTH_COPY.verify.otpBoxAccessibilityPrefix}
            errorTestID="verify-error-text"
          />

          <View style={s.resendArea}>
            {canResend ? (
              <TouchableOpacity
                testID="verify-resend-btn"
                style={s.resendTouch}
                onPress={handleResend}
                disabled={resendLoading}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={AUTH_COPY.verify.resendAction}
              >
                {resendLoading ? (
                  <ActivityIndicator size="small" color={Colors.primaryStrong} />
                ) : (
                  <Text
                    style={s.resendActiveTxt}
                    maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                  >
                    {AUTH_COPY.verify.resendAction}
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <Text
                testID="verify-resend-timer"
                style={s.resendWaitTxt}
                maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
              >
                {AUTH_COPY.verify.resendWaitPrefix} {timerStr}
              </Text>
            )}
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
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.primaryStrong,
    textAlign: 'center',
  },
  resendArea: {
    alignItems: 'center',
    gap: Spacing.space1,
  },
  resendTouch: {
    minHeight: Spacing.touch,
    paddingHorizontal: Spacing.space3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendWaitTxt: {
    ...RTLText,
    fontFamily: Typography.bodyMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  resendActiveTxt: {
    ...RTLText,
    fontFamily: Typography.labelMd.fontFamily,
    fontSize: Typography.bodyMd.fontSize,
    lineHeight: lineHeightFor(Typography.bodyMd.fontSize),
    color: Colors.orangeDeep,
    textAlign: 'center',
  },
  changeEmailTouch: {
    minHeight: Spacing.touch,
    paddingHorizontal: Spacing.space3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeEmailTxt: {
    ...RTLText,
    fontFamily: Typography.caption.fontFamily,
    fontSize: Typography.caption.fontSize,
    lineHeight: lineHeightFor(Typography.caption.fontSize),
    color: Colors.textMuted,
    textAlign: 'center',
  },
})
