import { useState, useRef, useEffect } from 'react'
import { Colors, BrandColors } from '../../src/constants/colors'
import { Gradients } from '../../src/constants/gradients'
import { Spacing } from '../../src/constants/spacing'
import { Shadows } from '../../src/constants/shadows'
import { Radius } from '../../src/constants/radius'
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Modal,
} from 'react-native'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuthStore } from '../../src/store/authStore'
import { useBlockedStore } from '../../src/store/blockedStore'
import { toastService } from '../../src/store/toastStore'
import { authApi } from '../../src/api/auth'
import { Ionicons } from '@expo/vector-icons'
import { AppInput } from '../../src/components/ui/AppInput'
import { AppButton } from '../../src/components/ui/AppButton'
import { GoogleIcon } from '../../src/components/ui/GoogleIcon'
import { BlurView } from 'expo-blur'
import { validateLogin, normalizeEmail } from '../../src/utils/authValidation'
import { logError } from '../../src/utils/safeLog'
import { dialogService } from '../../src/store/dialogStore'
import { resolveRedirect } from '../../src/utils/listing-detail/safeRedirect'
import { needsVerification, pickVerificationToken } from '../../src/utils/verificationFlow'
import { usePendingVerificationStore } from '../../src/store/pendingVerificationStore'
import { TermsConsentCheckbox } from '../../src/components/moderation'
import type { AppleLoginPayload } from '../../src/types/auth.types'
import {
  AGE_CONFIRMATION_LABEL_AR,
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  isAgeConfirmationRequiredError,
  isOAuthConsentRequiredError,
  isTermsRequiredError,
} from '../../src/utils/termsAndContentErrors'
import { notifyTermsConsentRequired } from '../../src/utils/termsConsentFeedback'
import { lineHeightFor } from '../../src/constants/typography'
import { RTLText } from '../../src/constants/rtl'
import {
  configureGoogleSignIn,
  GoogleSignin,
  statusCodes,
  isSuccessResponse,
  isErrorWithCode,
  isGoogleSignInAvailable,
} from '../../src/services/googleAuth'
import {
  isAppleAuthAvailable,
  signInWithApple,
  AppleAuthenticationButton,
  AppleAuthenticationButtonType,
  AppleAuthenticationButtonStyle,
} from '../../src/services/appleAuth'

type PendingOAuthConsent =
  | { provider: 'google'; idToken: string }
  | { provider: 'apple'; payload: AppleLoginPayload }

export default function LoginScreen() {
  const insets = useSafeAreaInsets()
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

  useEffect(() => {
    configureGoogleSignIn()
    isAppleAuthAvailable().then(setAppleAvailable)
  }, [])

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

  const handleLogin = async () => {
    setGeneralError('')
    const cleanEmail = normalizeEmail(email)
    const result = validateLogin({ email: cleanEmail, password })

    if (!result.isValid) {
      setErrors(result.errors)
      return
    }

    setLoading(true)
    try {
      const res = await authApi.login({ email: cleanEmail, password })
      if (needsVerification(res.data)) {
        usePendingVerificationStore.getState().setPending({
          email: cleanEmail,
          token: pickVerificationToken(res.data),
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        })
        const emailParam = encodeURIComponent(cleanEmail)
        const redirParam = redirect ? `&redirect=${encodeURIComponent(redirect)}` : ''
        router.replace(`/(auth)/verify-email?email=${emailParam}${redirParam}` as any)
        return
      }

      await setAuth(res.data.user!, res.data.accessToken!, res.data.refreshToken!)
      setTimeout(() => {
        router.replace(resolveRedirect(redirect) as any)
      }, 100)
    } catch (e: any) {
      const status = e?.response?.status
      const data = e?.response?.data
      const code = data?.code

      if (status === 403 && (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_SUSPENDED')) {
        useBlockedStore.getState().setBlocked({
          code,
          suspendedUntil: data?.suspendedUntil,
        })
        router.replace('/(auth)/account-blocked')
        return
      }

      logError('Login Error', e)
      let msg = e?.response?.data?.message
      if (Array.isArray(msg)) msg = msg[0]
      const serverMsg = msg || e?.message || 'بيانات الدخول غير صحيحة'

      if (serverMsg.includes('البريد')) {
        setErrors((prev) => ({ ...prev, email: serverMsg }))
      } else if (serverMsg.includes('كلمة المرور')) {
        setErrors((prev) => ({ ...prev, password: serverMsg }))
      } else {
        setGeneralError(serverMsg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setGeneralError('')
    if (!isGoogleSignInAvailable() || !GoogleSignin) {
      dialogService.alert(
        'تنبيه',
        'تسجيل الدخول عبر Google الأصلي يتطلب Development Build ولا يعمل داخل تطبيق Expo Go.\n\nيرجى تشغيل التطبيق بنسخة Development Build (npx expo run:ios أو npx expo run:android).'
      )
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
        throw new Error('تعذر الحصول على رمز التحقق من Google. يرجى إعادة المحاولة.')
      }
      googleIdToken = idToken

      const res = await authApi.loginGoogle(idToken)
      await setAuth(res.data.user!, res.data.accessToken!, res.data.refreshToken!)

      setTimeout(() => {
        router.replace(resolveRedirect(redirect) as any)
      }, 100)
    } catch (err: any) {
      if (isOAuthConsentRequiredError(err) && googleIdToken) {
        setOauthTermsChecked(false)
        setOauthTermsError('')
        setOauthAgeChecked(false)
        setOauthAgeError('')
        setPendingOAuthConsent({ provider: 'google', idToken: googleIdToken })
        return
      }

      const status = err?.response?.status
      const data = err?.response?.data
      const code = data?.code

      if (status === 403 && (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_SUSPENDED')) {
        useBlockedStore.getState().setBlocked({
          code,
          suspendedUntil: data?.suspendedUntil,
        })
        router.replace('/(auth)/account-blocked')
        return
      }

      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) {
          return
        }
        if (err.code === statusCodes.IN_PROGRESS) {
          return
        }
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          dialogService.alert('تنبيه', 'خدمات Google Play غير متوفرة على هذا الجهاز.')
          return
        }
      }

      logError('Google Login Error', err)
      let msg = err?.response?.data?.message || err?.message || 'فشل تسجيل الدخول بواسطة Google'
      if (Array.isArray(msg)) msg = msg[0]
      dialogService.alert('خطأ في تسجيل الدخول', msg)
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleAppleLogin = async () => {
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

      if (needsVerification(res.data)) {
        usePendingVerificationStore.getState().setPending({
          email: res.data.user?.email || '',
          token: pickVerificationToken(res.data),
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        })
        const emailParam = encodeURIComponent(res.data.user?.email || '')
        const redirParam = redirect ? `&redirect=${encodeURIComponent(redirect)}` : ''
        router.replace(`/(auth)/verify-email?email=${emailParam}${redirParam}` as any)
        return
      }

      await setAuth(res.data.user!, res.data.accessToken!, res.data.refreshToken!)

      setTimeout(() => {
        router.replace(resolveRedirect(redirect) as any)
      }, 100)
    } catch (err: any) {
      if (isOAuthConsentRequiredError(err) && applePayload) {
        setOauthTermsChecked(false)
        setOauthTermsError('')
        setOauthAgeChecked(false)
        setOauthAgeError('')
        setPendingOAuthConsent({ provider: 'apple', payload: applePayload })
        return
      }

      const status = err?.response?.status
      const data = err?.response?.data
      const code = data?.code

      if (status === 403 && (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_SUSPENDED')) {
        useBlockedStore.getState().setBlocked({
          code,
          suspendedUntil: data?.suspendedUntil,
        })
        router.replace('/(auth)/account-blocked')
        return
      }

      if (status === 400 && code === 'APPLE_EMAIL_REQUIRED') {
        dialogService.alert(
          'مطلوب البريد الإلكتروني',
          'يلزم مشاركة البريد الإلكتروني لتسجيل الدخول بواسطة Apple. يرجى إزالة التطبيق من إعدادات Apple ID ثم المحاولة مجدداً مع تفعيل مشاركة البريد.'
        )
        return
      }

      if (status === 409 && code === 'ACCOUNT_LINK_REQUIRED') {
        dialogService.alert(
          'حساب موجود مسبقاً',
          'هذا البريد مسجل مسبقاً. يرجى تسجيل الدخول بحسابك أولاً ثم ربط Apple من الملف الشخصي.'
        )
        return
      }

      if (status === 503) {
        dialogService.alert(
          'الخدمة غير متوفرة',
          'خدمة تسجيل الدخول بواسطة Apple غير متوفرة حالياً، يرجى المحاولة لاحقاً.'
        )
        return
      }

      if (status === 401) {
        dialogService.alert(
          'خطأ في تسجيل الدخول',
          'تعذر تسجيل الدخول بواسطة Apple، حاول مرة تانية'
        )
        return
      }

      logError('Apple Login Error', err)
      dialogService.alert(
        'خطأ في تسجيل الدخول',
        'تعذر تسجيل الدخول بواسطة Apple، حاول مرة تانية'
      )
    } finally {
      setAppleLoading(false)
    }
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
          : await authApi.loginApple({
              ...pendingOAuthConsent.payload,
              acceptTerms: true,
              ageConfirmed: true,
            })

      setPendingOAuthConsent(null)
      setOauthTermsChecked(false)
      setOauthAgeChecked(false)

      if (needsVerification(res.data)) {
        usePendingVerificationStore.getState().setPending({
          email: res.data.user?.email || '',
          token: pickVerificationToken(res.data),
          accessToken: res.data.accessToken,
          refreshToken: res.data.refreshToken,
          user: res.data.user,
        })
        const emailParam = encodeURIComponent(res.data.user?.email || '')
        const redirParam = redirect ? `&redirect=${encodeURIComponent(redirect)}` : ''
        router.replace(`/(auth)/verify-email?email=${emailParam}${redirParam}` as never)
        return
      }

      if (res.data.user && res.data.accessToken && res.data.refreshToken) {
        await setAuth(res.data.user, res.data.accessToken, res.data.refreshToken)
        setTimeout(() => {
          router.replace(resolveRedirect(redirect) as never)
        }, 100)
      }
    } catch (err: unknown) {
      if (isTermsRequiredError(err)) {
        setOauthTermsError(TERMS_REQUIRED_MESSAGE_AR)
      } else if (isAgeConfirmationRequiredError(err)) {
        setOauthAgeError(AGE_CONFIRMATION_REQUIRED_MESSAGE_AR)
      } else {
        logError('OAuth Terms Confirm Error', err)
        setOauthTermsError('تعذّر إكمال إنشاء الحساب، يرجى المحاولة مجدداً')
      }
    } finally {
      setOauthTermsSubmitting(false)
    }
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            s.scroll,
            { paddingTop: insets.top + Spacing.space6 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo Brand Header */}
          <View style={s.logoHero}>
            {/* Unified Brand Lockup */}
            <View style={s.brandLockup} accessible={true} accessibilityRole="header" accessibilityLabel="سوق ون">
              <Image
                source={require('../../assets/logo.png')}
                style={s.logoImg}
                contentFit="contain"
              />
              <Text style={s.brandTitle}>
                <Text style={s.brandTitleTurquoise}>سوق </Text>
                <Text style={s.brandTitleOrange}>ون</Text>
              </Text>
            </View>
            <Text style={s.brandSub}>منصتك الأولى للسيارات والخدمات في سلطنة عمان 🇴🇲</Text>
          </View>

          {/* Glassmorphism Card */}
          <BlurView
            intensity={Platform.OS === 'ios' ? 70 : 85}
            tint="light"
            blurMethod="dimezisBlurView"
            style={s.card}
          >
            <View style={s.glassWash} pointerEvents="none" />
            <View style={s.form}>
              {generalError ? <Text style={s.errorTxt}>{generalError}</Text> : null}

              <AppInput
                label="البريد الإلكتروني"
                iconRight="mail-outline"
                value={email}
                onChangeText={(v) => {
                  setEmail(v)
                  clearFieldError('email')
                }}
                placeholder="أدخل بريدك الإلكتروني"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => pwRef.current?.focus()}
                error={errors.email}
              />

              <AppInput
                ref={pwRef}
                label="كلمة المرور"
                iconRight="lock-closed-outline"
                iconLeft={showPw ? 'eye' : 'eye-off'}
                onIconLeftPress={() => setShowPw((v) => !v)}
                value={password}
                onChangeText={(v) => {
                  setPassword(v)
                  clearFieldError('password')
                }}
                placeholder="أدخل كلمة المرور"
                secureTextEntry={!showPw}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                error={errors.password}
              />

              <TouchableOpacity
                onPress={() => router.push('/(auth)/forgot-password')}
                activeOpacity={0.7}
                style={s.forgotRow}
              >
                <Text style={s.forgotTxt}>نسيت كلمة المرور؟</Text>
              </TouchableOpacity>

              <View style={s.actions}>
                <AppButton
                  title="تسجيل الدخول"
                  onPress={handleLogin}
                  loading={loading}
                  disabled={googleLoading || appleLoading}
                />

                <View style={s.divider}>
                  <View style={s.dividerLine} />
                  <Text style={s.dividerTxt}>أو</Text>
                  <View style={s.dividerLine} />
                </View>

                {/* Apple Sign In Button (iOS Only) */}
                {Platform.OS === 'ios' && appleAvailable && (
                  appleLoading ? (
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
                  )
                )}

                {/* Google Sign In Button */}
                <TouchableOpacity
                  style={s.googleBtn}
                  onPress={handleGoogleLogin}
                  disabled={loading || googleLoading || appleLoading}
                  activeOpacity={0.8}
                >
                  {googleLoading ? (
                    <ActivityIndicator size="small" color={BrandColors.googleText} />
                  ) : (
                    <>
                      <GoogleIcon size={18} />
                      <Text style={s.googleBtnTxt}>متابعة باستخدام Google</Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Continue as Guest Button */}
                <TouchableOpacity
                  style={s.guestBtn}
                  onPress={() => {
                    setGuest(true)
                    router.replace('/(tabs)')
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="compass-outline" size={17} color={Colors.primary} />
                  <Text style={s.guestBtnTxt}>المتابعة كزائر واستكشاف التطبيق</Text>
                </TouchableOpacity>
              </View>

              <View style={s.signupRow}>
                <Text style={s.signupTxt}>
                  ليس لديك حساب؟{'  '}
                  <Text
                    style={s.signupLink}
                    onPress={() => {
                      const target = redirect
                        ? `/(auth)/register?redirect=${encodeURIComponent(redirect)}`
                        : '/(auth)/register'
                      router.push(target as any)
                    }}
                  >
                    إنشاء حساب
                  </Text>
                </Text>
              </View>
            </View>
          </BlurView>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={pendingOAuthConsent !== null}
        transparent
        animationType="fade"
        onRequestClose={handleCancelOAuthTerms}
      >
        <View style={s.oauthModalOverlay} testID="oauth-terms-modal">
          <View style={s.oauthModalCard}>
            <Text style={s.oauthModalTitle}>الموافقة على الشروط والأحكام</Text>
            <Text style={s.oauthModalDesc}>
              لإكمال إنشاء حسابك الجديد في سوق ون، يرجى قراءة الشروط والأحكام وسياسة الخصوصية والموافقة عليها.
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
                accessibilityLabel={AGE_CONFIRMATION_LABEL_AR}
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
                    {oauthAgeChecked ? <Ionicons name="checkmark" size={16} color={Colors.white} /> : null}
                  </View>
                </View>
                <View style={s.consentLabelBlock}>
                  <Text style={s.consentLabelText}>{AGE_CONFIRMATION_LABEL_AR}</Text>
                </View>
              </TouchableOpacity>
              {oauthAgeError ? (
                <Text style={s.consentErrorText} accessibilityRole="alert" testID="oauth-age-error">
                  {oauthAgeError}
                </Text>
              ) : null}
            </View>

            <AppButton
              title="متابعة إنشاء الحساب"
              onPress={handleConfirmOAuthTerms}
              loading={oauthTermsSubmitting}
              visuallyDisabled={!oauthTermsChecked || !oauthAgeChecked}
              testID="oauth-terms-confirm-btn"
            />

            <TouchableOpacity
              style={s.oauthCancelBtn}
              onPress={handleCancelOAuthTerms}
              disabled={oauthTermsSubmitting}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="إلغاء"
              testID="oauth-terms-cancel"
            >
              <Text style={s.oauthCancelText}>إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.surfaceAlt },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 40 },

  logoHero: {
    alignItems: 'center',
    gap: 3,
    marginTop: Spacing.space2,
    marginBottom: Spacing.space2,
    paddingHorizontal: Spacing.space5,
  },
  brandLockup: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
  },
  logoImg: {
    width: 150,
    height: 150,
    backgroundColor: 'transparent',
    marginBottom: 0,
  },
  brandTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 25,
    lineHeight: 32,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: -25,
    marginBottom: 3.5,
  },
  brandTitleTurquoise: {
    color: Colors.primary,
  },
  brandTitleOrange: {
    color: Colors.amberBright,
  },
  brandSub: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 260,
    writingDirection: 'rtl',
  },

  card: {
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'ios' ? Colors.whiteAlpha72 : Colors.whiteAlpha88,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.space4,
    marginTop: 4,
    padding: Spacing.space4,
    borderWidth: 1,
    borderColor: Colors.whiteAlpha85,
    ...Platform.select({
      ios: {
        shadowColor: Colors.slateHeading,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
      },
      android: { elevation: 2 },
    }),
    gap: 12,
  },
  glassWash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.whiteAlpha25,
  },

  form: { gap: 10 },
  errorTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 17,
    color: Colors.error,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  forgotRow: { alignSelf: 'flex-end', marginTop: 1 },
  forgotTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
  actions: { gap: 8, marginTop: 2 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    marginVertical: 1,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerTxt: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.textMuted,
  },

  appleBtn: {
    width: '100%',
    height: 40,
  },
  appleLoadingBox: {
    width: '100%',
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.gray100Surface,
    justifyContent: 'center',
    alignItems: 'center',
  },

  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: BrandColors.googleBorder,
    gap: 8,
    ...Shadows.sm,
  },
  googleBtnTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: BrandColors.googleText,
  },

  guestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    gap: 6,
    marginTop: 1,
  },
  guestBtnTxt: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: Colors.text,
  },

  signupRow: { alignItems: 'center', marginTop: 2 },
  signupTxt: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  signupLink: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.primary,
  },
  oauthModalOverlay: {
    flex: 1,
    backgroundColor: Colors.scrimDark45,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
  },
  oauthModalCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.space5,
    gap: Spacing.space3,
    ...Shadows.md,
  },
  oauthModalTitle: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 17,
    lineHeight: lineHeightFor(17),
    color: Colors.text,
  },
  oauthModalDesc: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.textMuted,
  },
  oauthCancelBtn: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oauthCancelText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.textMuted,
    writingDirection: 'rtl',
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
    fontFamily: 'Almarai_400Regular',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.text,
    textAlign: 'left',
  },
  consentErrorText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.error,
    textAlign: 'left',
    paddingHorizontal: Spacing.space1,
  },
})
