import { useState, useEffect, useCallback, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as SecureStore from 'expo-secure-store'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { Spacing } from '../../src/constants/spacing'
import { AppButton } from '../../src/components/ui/AppButton'
import { AppInput } from '../../src/components/ui/AppInput'
import { GoogleIcon } from '../../src/components/ui/GoogleIcon'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import { AUTH_LAYOUT_THRESHOLDS } from '../../src/components/auth/authLayoutMetrics'
import { WizardKeyboardScrollView } from '../../src/components/wizard/WizardKeyboardScrollView'
import {
  FloatingGlassTopBar,
  getFloatingTopBarContentPaddingTop,
} from '../../src/components/navigation/FloatingGlassTopBar'
import { authApi } from '../../src/api/auth'
import { usersApi, DeleteAccountPayload } from '../../src/api/users'
import { useAuthStore } from '../../src/store/authStore'
import { dialogService } from '../../src/store/dialogStore'
import { formatDeletionDate } from '../../src/utils/formatDeletionDate'
import { logError } from '../../src/utils/safeLog'
import { useAccountDeletion } from '../../src/hooks/useAccountDeletion'
import {
  GoogleSignin,
  isGoogleSignInAvailable,
  isSuccessResponse,
  isErrorWithCode,
  statusCodes,
} from '../../src/services/googleAuth'
import {
  isAppleAuthAvailable,
  performAppleReauth,
  AppleReauthResult,
  AppleAuthError,
} from '../../src/services/appleAuth'

/** Action button (46) + GlassButtonBar vertical padding (4 * 2) = 54pt. */
export const DELETE_ACCOUNT_BAR_OUTER_HEIGHT = 46 + Spacing.space1 * 2
/** Breathing space between the last scrolled field/helper and the pinned GlassButtonBar. */
export const DELETE_ACCOUNT_SCROLL_BOTTOM_GAP = Spacing.space6

export function computeDeleteAccountBarBottom(bottomInset: number): number {
  return Math.max(bottomInset, Spacing.space4) + Spacing.space3
}

export function computeDeleteAccountScrollPaddingBottom(bottomInset: number): number {
  return (
    computeDeleteAccountBarBottom(bottomInset) +
    DELETE_ACCOUNT_BAR_OUTER_HEIGHT +
    DELETE_ACCOUNT_SCROLL_BOTTOM_GAP
  )
}

export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets()
  const user = useAuthStore((s) => s.user)
  const { cancelling, handleCancelDeletion } = useAccountDeletion()

  // Initial Fetch & Loading State
  const [initialLoading, setInitialLoading] = useState(true)
  const [initialError, setInitialError] = useState(false)

  // Reauth method determined by server
  const [reauthMethod, setReauthMethod] = useState<'password' | 'google' | 'apple' | 'confirmation'>(
    user?.deletionReauthMethod || 'confirmation'
  )

  // Form Fields
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [googleIdToken, setGoogleIdToken] = useState<string | null>(null)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [appleCredentials, setAppleCredentials] = useState<AppleReauthResult | null>(null)
  const [appleLoading, setAppleLoading] = useState(false)
  const [appleAvailable, setAppleAvailable] = useState<boolean | null>(null)
  const [confirmation, setConfirmation] = useState('')

  // Field Focus & Blur States
  const [focusedField, setFocusedField] = useState<string | null>(null)
  const [confirmationBlurred, setConfirmationBlurred] = useState(false)

  // Submission State
  const [submitting, setSubmitting] = useState(false)

  const isScheduled = Boolean(user?.deletionScheduledAt)

  const fetchInitialData = useCallback(async () => {
    setInitialLoading(true)
    setInitialError(false)
    try {
      const res = await authApi.me()
      const data = res.data as any
      const freshUser = data?.user ?? data
      if (freshUser) {
        useAuthStore.getState().updateUser(freshUser)
        if (freshUser.deletionReauthMethod) {
          setReauthMethod(freshUser.deletionReauthMethod)
        }
      }
    } catch {
      setInitialError(true)
    } finally {
      setInitialLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchInitialData()
    isAppleAuthAvailable().then(setAppleAvailable)
  }, [fetchInitialData])

  // Google Sign-In Confirmation
  const handleGoogleConfirm = async () => {
    if (!isGoogleSignInAvailable() || !GoogleSignin) {
      return
    }

    setGoogleLoading(true)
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
        dialogService.alert('خطأ', 'تعذر الحصول على رمز التحقق من Google. يرجى إعادة المحاولة.')
        return
      }

      setGoogleIdToken(idToken)
    } catch (err: any) {
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED || err.code === statusCodes.IN_PROGRESS) {
          return
        }
      }
      dialogService.alert('خطأ', 'فشل التحقق عبر حساب Google. يرجى إعادة المحاولة.')
    } finally {
      setGoogleLoading(false)
    }
  }

  // Apple Sign-In Confirmation
  const handleAppleConfirm = async () => {
    setAppleLoading(true)
    try {
      const creds = await performAppleReauth()
      if (!creds) {
        return
      }
      if (!creds.appleAuthorizationCode) {
        dialogService.alert('خطأ', 'لم يتم استلام رمز التفويض من Apple. يرجى المحاولة مرة أخرى.')
        return
      }
      setAppleCredentials(creds)
    } catch (err: any) {
      logError('Apple Reauth Error', err)
      const msg =
        err instanceof AppleAuthError
          ? err.message
          : 'فشل التحقق عبر حساب Apple. يرجى إعادة المحاولة.'
      dialogService.alert('خطأ', msg)
    } finally {
      setAppleLoading(false)
    }
  }

  // Confirmation phrase validation
  const cleanConfirmation = confirmation.trim()
  const isPhraseValid = cleanConfirmation === 'حذف حسابي' || cleanConfirmation === 'DELETE'
  const showPhraseError = confirmationBlurred && cleanConfirmation.length > 0 && !isPhraseValid

  // Submission eligibility
  const isPasswordReady = reauthMethod !== 'password' || password.length > 0
  const isGoogleReady = reauthMethod !== 'google' || Boolean(googleIdToken)
  const isAppleReady =
    reauthMethod !== 'apple' ||
    Boolean(
      appleCredentials?.appleIdentityToken &&
      appleCredentials?.appleNonce &&
      appleCredentials?.appleAuthorizationCode
    )
  const isSubmitDisabled = !isPhraseValid || !isPasswordReady || !isGoogleReady || !isAppleReady || submitting

  // Submission Handler
  const handleSubmit = () => {
    if (isSubmitDisabled) return

    dialogService.confirm(
      'حذف الحساب',
      'هل أنت متأكد تماماً من رغبتك في تقديم طلب حذف حسابك؟',
      async () => {
        try {
          setSubmitting(true)
          const payload: DeleteAccountPayload = {
            confirmation: cleanConfirmation,
            ...(reauthMethod === 'password' ? { password } : {}),
            ...(reauthMethod === 'google' ? { googleIdToken: googleIdToken! } : {}),
            ...(reauthMethod === 'apple' && appleCredentials
              ? {
                  appleIdentityToken: appleCredentials.appleIdentityToken,
                  appleNonce: appleCredentials.appleNonce,
                  appleAuthorizationCode: appleCredentials.appleAuthorizationCode,
                }
              : {}),
          }

          await usersApi.deleteAccount(payload)

          dialogService.alert(
            'تم استلام الطلب',
            'تم استلام طلب حذف حسابك. ستصلك رسالة على بريدك الإلكتروني بالتفاصيل.',
            'success'
          )

          // ── Explicit Post-Deletion Sequence (Modification 1) ──
          // 1. Delete tokens from SecureStore FIRST so logout doesn't fire backend calls
          await SecureStore.deleteItemAsync('accessToken')
          await SecureStore.deleteItemAsync('refreshToken')

          // 2. Call authStore.logout() to clear all in-memory and local data
          await useAuthStore.getState().logout()

          // 3. Navigate to login screen ONCE
          router.replace('/(auth)/login')
        } catch (err: any) {
          if (reauthMethod === 'apple') {
            setAppleCredentials(null)
          }

          const status = err?.response?.status
          const serverMessage = err?.response?.data?.message
          const errorCode = err?.response?.data?.code

          let errorMsg = 'تعذر إتمام طلب حذف الحساب. يرجى المحاولة مرة أخرى.'

          if (status === 401 && errorCode === 'APPLE_REAUTH_REQUIRED') {
            errorMsg = 'يرجى إعادة المصادقة باستخدام Apple لمتابعة حذف الحساب.'
          } else if (
            status === 503 &&
            (errorCode === 'APPLE_REVOCATION_UNAVAILABLE' || errorCode === 'APPLE_SERVICE_ERROR')
          ) {
            errorMsg = 'تعذر إتمام الحذف الآن، حاول لاحقاً'
          } else if (typeof serverMessage === 'string') {
            errorMsg = serverMessage
          } else if (Array.isArray(serverMessage) && serverMessage.length > 0) {
            errorMsg = serverMessage[0]
          } else if (status === 401) {
            errorMsg = 'بيانات التحقق غير صحيحة. يرجى التأكد من كلمة المرور أو رمز التحقق.'
          } else if (status === 403) {
            errorMsg = 'لا يمكن حذف الحساب نظراً لحالة الحساب الحالية.'
          } else if (status === 409) {
            errorMsg = 'لديك عمليات دفع قيد المعالجة، لا يمكن حذف الحساب الآن.'
          } else if (status === 429) {
            errorMsg = 'تم تجاوز عدد المحاولات المسموح بها. يرجى المحاولة لاحقاً.'
          }

          dialogService.alert('خطأ', errorMsg)
        } finally {
          setSubmitting(false)
        }
      },
      'حذف حسابي',
      'إلغاء',
      true
    )
  }

  const actionBarRef = useRef<React.ComponentRef<typeof View> | null>(null)
  const barBottom = computeDeleteAccountBarBottom(insets.bottom)
  const scrollPaddingTop = getFloatingTopBarContentPaddingTop(insets.top)
  const scrollPaddingBottom = computeDeleteAccountScrollPaddingBottom(insets.bottom)

  return (
    <KeyboardAvoidingView
      style={s.keyboardAvoid}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={s.root}>
        {/* ── Floating Glass Top Bar (trailing actions omitted intentionally on destructive screen) ── */}
        <FloatingGlassTopBar
          testID="delete-account-top-bar"
          title="حذف الحساب"
          topInset={insets.top}
          onBack={() => router.back()}
        />

        <WizardKeyboardScrollView
          testID="delete-account-scroll"
          style={s.scrollView}
          footerClearance={scrollPaddingBottom}
          keepVisibleRef={actionBarRef}
          contentContainerStyle={[
            s.contentContainer,
            {
              paddingTop: scrollPaddingTop,
              paddingBottom: scrollPaddingBottom,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* ── Loading State ── */}
          {initialLoading ? (
            <View style={s.centerState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : initialError ? (
            /* ── Error State (Flat, no card) ── */
            <View testID="delete-account-error-state" style={s.errorState}>
              <View style={s.hairline} />
              <View style={s.errorStateBody}>
                <Text style={s.errorTitle}>تعذر تحميل بيانات الحساب</Text>
                <Text style={s.errorSubtitle}>تحقق من الاتصال وحاول مرة أخرى</Text>
                <AppButton
                  title="إعادة المحاولة"
                  variant="outline"
                  size="sm"
                  onPress={fetchInitialData}
                  style={s.retryBtn}
                />
              </View>
              <View style={s.hairline} />
            </View>
          ) : isScheduled ? (
            /* ── State: Scheduled For Deletion (Flat, no card) ── */
            <>
              <View testID="delete-account-scheduled-row" style={s.scheduledRow}>
                <View style={s.leadingIconCol}>
                  <Ionicons name="time-outline" size={20} color={Colors.orangePrimary} />
                </View>
                <View style={s.bannerTextCol}>
                  <Text style={s.scheduledTitle}>حسابك مجدول للحذف</Text>
                  <Text style={s.scheduledDate}>
                    {formatDeletionDate(user?.deletionScheduledAt)}
                  </Text>
                  <Text style={s.scheduledSubtitle}>
                    إعلاناتك ومعلوماتك مخفية حالياً. يمكنك إلغاء الطلب في أي وقت قبل هذا الموعد.
                  </Text>
                </View>
              </View>

              {/* What happens after deletion */}
              <Text style={s.sectionHeaderTitle}>ماذا سيحدث بعد الموعد</Text>
              <View testID="delete-account-scheduled-list" style={s.flatList}>
                <View style={s.hairline} />

                {/* Row 3 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="person-remove-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    بعد انتهاء المهلة تُحذف بياناتك الشخصية (الاسم والإيميل ورقم الهاتف والصور وبيانات التواصل والموقع) ولا يمكن استرجاعها.
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 4 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="chatbubbles-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    الرسائل التي أرسلتها تبقى ظاهرة للطرف الآخر باسم «مستخدم محذوف».
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 5 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="card-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    لن يتم استرداد قيمة أي اشتراك أو خدمة مدفوعة، وتُحفظ سجلات الدفع وفق المتطلبات المحاسبية والقانونية في سلطنة عُمان.
                  </Text>
                </View>
                <View style={s.hairline} />
              </View>
            </>
          ) : (
            /* ── State: Not Scheduled (Flat, no card) ── */
            <>
              {/* Flat Warning Row */}
              <View testID="delete-account-warning-row" style={s.warningRow}>
                <View style={s.leadingIconCol}>
                  <Ionicons name="warning-outline" size={20} color={Colors.error} />
                </View>
                <View style={s.bannerTextCol}>
                  <Text style={s.warningTitle}>
                    حذف الحساب إجراء لا يمكن التراجع عنه بعد انتهاء المهلة
                  </Text>
                  <Text style={s.warningSubtitle}>
                    راجع ما سيحدث قبل المتابعة. يمكنك إلغاء الطلب خلال 5 أيام.
                  </Text>
                </View>
              </View>

              {/* What will happen section */}
              <Text style={s.sectionHeaderTitle}>ماذا سيحدث عند الحذف</Text>
              <View testID="delete-account-what-happens-list" style={s.flatList}>
                <View style={s.hairline} />

                {/* Row 1 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="eye-off-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    عند تأكيد الطلب يتم إخفاء إعلاناتك وملفاتك الشخصية فوراً، وتسجيل خروجك من كل الأجهزة، وإيقاف التجديد التلقائي لاشتراكك.
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 2 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="time-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    لديك 5 أيام لإلغاء الطلب من الإعدادات ثم حذف الحساب ثم الضغط على «إلغاء طلب الحذف».
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 3 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="person-remove-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    بعد انتهاء المهلة تُحذف بياناتك الشخصية (الاسم والإيميل ورقم الهاتف والصور وبيانات التواصل والموقع) ولا يمكن استرجاعها.
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 4 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="chatbubbles-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    الرسائل التي أرسلتها تبقى ظاهرة للطرف الآخر باسم «مستخدم محذوف».
                  </Text>
                </View>
                <View style={s.hairline} />

                {/* Row 5 */}
                <View style={s.rowItem}>
                  <View style={s.rowIconCol}>
                    <Ionicons name="card-outline" size={18} color={Colors.slateBody} />
                  </View>
                  <Text style={s.rowText}>
                    لن يتم استرداد قيمة أي اشتراك أو خدمة مدفوعة، وتُحفظ سجلات الدفع وفق المتطلبات المحاسبية والقانونية في سلطنة عُمان.
                  </Text>
                </View>
                <View style={s.hairline} />
              </View>

              {/* Confirmation Inputs Section */}
              <Text style={s.sectionHeaderTitle}>تأكيد الحذف</Text>
              <View testID="delete-account-fields-group" style={s.fieldsGroup}>
                {/* Field A: Reauth Method */}
                {reauthMethod === 'password' && (
                  <AppInput
                    testID="delete-account-password-input"
                    label="كلمة المرور"
                    labelStyle="notched"
                    labelBackground={Colors.surfaceAlt}
                    iconRight="lock-closed-outline"
                    iconLeft={showPassword ? 'eye' : 'eye-off'}
                    onIconLeftPress={() => setShowPassword(!showPassword)}
                    iconLeftAccessibilityLabel={
                      showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
                    }
                    placeholder="أدخل كلمة المرور"
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    inputWrapStyle={focusedField === 'password' ? s.notchedFocused : undefined}
                    secureTextEntry={!showPassword}
                    accessibilityHint="مطلوب"
                    maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                  />
                )}

                {reauthMethod === 'google' && (
                  <View style={s.reauthBlock}>
                    <Text style={s.reauthLabel}>التحقق بحساب Google</Text>
                    {googleIdToken ? (
                      <View style={s.confirmedRowWrap}>
                        <View style={s.hairline} />
                        <View style={s.confirmedRow}>
                          <Ionicons name="checkmark-circle" size={20} color={Colors.emeraldBright} />
                          <Text style={s.confirmedText}>تم التأكيد بحساب Google</Text>
                        </View>
                        <View style={s.hairline} />
                      </View>
                    ) : (
                      <>
                        <TouchableOpacity
                          testID="delete-account-google-btn"
                          style={[
                            s.googleBtn,
                            !isGoogleSignInAvailable() && s.googleBtnDisabled,
                          ]}
                          onPress={handleGoogleConfirm}
                          disabled={!isGoogleSignInAvailable() || googleLoading}
                          activeOpacity={0.8}
                          accessibilityRole="button"
                          accessibilityLabel="تأكيد بحساب Google"
                          accessibilityHint="مطلوب"
                        >
                          {googleLoading ? (
                            <ActivityIndicator size="small" color={Colors.slateDark} />
                          ) : (
                            <>
                              <GoogleIcon size={20} />
                              <Text style={s.googleBtnText}>تأكيد بحساب Google</Text>
                            </>
                          )}
                        </TouchableOpacity>
                        {!isGoogleSignInAvailable() && (
                          <Text style={s.helpText}>
                            التأكيد بحساب Google غير متاح في هذه النسخة، يمكنك طلب الحذف عبر البريد الإلكتروني للدعم
                          </Text>
                        )}
                      </>
                    )}
                  </View>
                )}

                {reauthMethod === 'apple' && (
                  <View style={s.reauthBlock}>
                    <Text style={s.reauthLabel}>التحقق بحساب Apple</Text>
                    {appleCredentials ? (
                      <View style={s.confirmedRowWrap}>
                        <View style={s.hairline} />
                        <View style={s.confirmedRow}>
                          <Ionicons name="checkmark-circle" size={20} color={Colors.emeraldBright} />
                          <Text style={s.confirmedText}>تم التأكيد بحساب Apple</Text>
                        </View>
                        <View style={s.hairline} />
                      </View>
                    ) : Platform.OS !== 'ios' || appleAvailable === false ? (
                      <View style={s.unsupportedRowWrap}>
                        <View style={s.hairline} />
                        <View style={s.unsupportedRow}>
                          <View style={s.leadingIconCol}>
                            <Ionicons
                              name="information-circle-outline"
                              size={20}
                              color={Colors.amberText}
                            />
                          </View>
                          <Text style={s.unsupportedText} testID="apple-unsupported-message">
                            حسابك مسجل باستخدام Apple. لإتمام حذف الحساب، يرجى المتابعة من جهاز iOS أو تعيين كلمة مرور لحسابك أولاً.
                          </Text>
                        </View>
                        <View style={s.hairline} />
                      </View>
                    ) : (
                      <TouchableOpacity
                        testID="delete-account-apple-btn"
                        style={s.appleConfirmBtn}
                        onPress={handleAppleConfirm}
                        disabled={appleLoading}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel="تأكيد بحساب Apple"
                        accessibilityHint="مطلوب"
                      >
                        {appleLoading ? (
                          <ActivityIndicator size="small" color={Colors.white} />
                        ) : (
                          <>
                            <Ionicons name="logo-apple" size={20} color={Colors.white} />
                            <Text style={s.appleConfirmBtnText}>تأكيد بحساب Apple</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Field B: Confirmation Phrase */}
                <View style={s.confirmFieldWrap}>
                  <AppInput
                    testID="delete-account-confirm-input"
                    label="اكتب «حذف حسابي» للتأكيد"
                    labelStyle="notched"
                    labelBackground={Colors.surfaceAlt}
                    iconRight="trash-outline"
                    placeholder="حذف حسابي"
                    value={confirmation}
                    onChangeText={setConfirmation}
                    onFocus={() => setFocusedField('confirmation')}
                    onBlur={() => {
                      setFocusedField(null)
                      setConfirmationBlurred(true)
                    }}
                    inputWrapStyle={
                      showPhraseError
                        ? s.notchedError
                        : focusedField === 'confirmation'
                        ? s.notchedFocused
                        : undefined
                    }
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityHint="مطلوب"
                    maxFontSizeMultiplier={AUTH_LAYOUT_THRESHOLDS.maxFontSizeMultiplier}
                  />
                  {showPhraseError ? (
                    <Text style={s.errorText}>
                      العبارة غير مطابقة. يجب كتابة «حذف حسابي» أو «DELETE» للمتابعة.
                    </Text>
                  ) : (
                    <Text style={s.helpText}>يجب كتابة العبارة كما هي للمتابعة</Text>
                  )}
                </View>
              </View>
            </>
          )}
        </WizardKeyboardScrollView>

        {/* ── Pinned Glass Bottom Action Bar ── */}
        {!initialLoading && !initialError && (
          <View
            ref={actionBarRef}
            testID="delete-account-action-bar-wrap"
            style={[s.pinnedBarWrap, { bottom: barBottom }]}
          >
            <GlassButtonBar testID="delete-account-action-bar">
              {isScheduled ? (
                <AppButton
                  testID="delete-account-cancel-btn"
                  title="إلغاء طلب الحذف"
                  variant="primary"
                  onPress={handleCancelDeletion}
                  loading={cancelling}
                />
              ) : (
                <TouchableOpacity
                  testID="delete-account-submit-btn"
                  style={[
                    s.deleteBtn,
                    isSubmitDisabled && s.deleteBtnDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={isSubmitDisabled}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSubmitDisabled }}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={18} color={Colors.white} />
                      <Text style={s.deleteBtnText}>حذف حسابي</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </GlassButtonBar>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  root: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: Spacing.space5,
  },
  centerState: {
    marginTop: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.slateSoftBorder,
  },

  /* Error State (Flat) */
  errorState: {
    marginTop: 22,
  },
  errorStateBody: {
    paddingVertical: Spacing.space6,
    alignItems: 'center',
  },
  errorTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space1,
  },
  errorSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 19,
    color: Colors.slateSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: Spacing.space3,
  },
  retryBtn: {
    alignSelf: 'center',
  },

  /* Flat Warning & Scheduled Rows */
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
    marginTop: 22,
  },
  scheduledRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
    marginTop: 22,
  },
  leadingIconCol: {
    width: 20,
    alignItems: 'center',
    marginTop: 1,
  },
  bannerTextCol: {
    flex: 1,
    gap: 2,
  },
  warningTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.dangerDeep,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  warningSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 19,
    color: Colors.slateSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  scheduledTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.orangeDarkText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  scheduledDate: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.orangeDarkText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  scheduledSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 19,
    color: Colors.orangeDeep,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  /* Sections & Flat Hairline List */
  sectionHeaderTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.text,
    marginTop: 26,
    marginBottom: Spacing.space1,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  flatList: {
    width: '100%',
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
    paddingVertical: Spacing.space3,
  },
  rowIconCol: {
    width: 20,
    alignItems: 'center',
    marginTop: 1,
  },
  rowText: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.slateBody,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  /* Confirmation Fields (Flat) */
  fieldsGroup: {
    marginTop: Spacing.space3,
    gap: Spacing.space4,
  },
  confirmFieldWrap: {
    gap: Spacing.space2,
  },
  notchedFocused: {
    borderColor: Colors.primary,
  },
  notchedError: {
    borderColor: Colors.error,
  },
  helpText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 18,
    color: Colors.slateSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  errorText: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 18,
    color: Colors.error,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  /* Google / Apple Reauth (Flat) */
  reauthBlock: {
    gap: Spacing.space2,
  },
  reauthLabel: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  googleBtn: {
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.slateBorderStrong,
    backgroundColor: Colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  googleBtnDisabled: {
    opacity: 0.5,
  },
  googleBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.text,
    writingDirection: 'rtl',
  },
  confirmedRowWrap: {
    width: '100%',
  },
  confirmedRow: {
    paddingVertical: Spacing.space3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  confirmedText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: Colors.greenDarkText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  appleConfirmBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.shadowBlack,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
  },
  appleConfirmBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.white,
    writingDirection: 'rtl',
  },
  unsupportedRowWrap: {
    width: '100%',
  },
  unsupportedRow: {
    paddingVertical: Spacing.space3,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space3,
  },
  unsupportedText: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 19,
    color: Colors.warningText,
    textAlign: 'left',
    writingDirection: 'rtl',
  },

  /* Pinned Glass Bottom Action Bar */
  pinnedBarWrap: {
    position: 'absolute',
    start: Spacing.space5,
    end: Spacing.space5,
    zIndex: 10,
  },
  deleteBtn: {
    height: 46,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.space2,
    backgroundColor: Colors.error,
  },
  deleteBtnDisabled: {
    opacity: 0.45,
  },
  deleteBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 14.5,
    lineHeight: 20,
    color: Colors.white,
    writingDirection: 'rtl',
  },
})
