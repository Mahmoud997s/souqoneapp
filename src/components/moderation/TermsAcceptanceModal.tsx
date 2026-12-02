import React, { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { authApi } from '../../api/auth'
import { termsApi } from '../../api/terms'
import { Colors } from '../../constants/colors'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../constants/legal'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { lineHeightFor } from '../../constants/typography'
import { useAuthStore } from '../../store/authStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { toastService } from '../../store/toastStore'
import type { User } from '../../types/auth.types'
import {
  TERMS_VERSION_MISMATCH_MESSAGE_AR,
  isTermsVersionMismatchError,
} from '../../utils/termsAndContentErrors'

export function TermsAcceptanceModal() {
  const insets = useSafeAreaInsets()
  const visible = useTermsGateStore((s) => s.visible)
  const reason = useTermsGateStore((s) => s.reason)
  const dismissForBrowsing = useTermsGateStore((s) => s.dismissForBrowsing)
  const close = useTermsGateStore((s) => s.close)
  const reset = useTermsGateStore((s) => s.reset)

  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const logout = useAuthStore((s) => s.logout)

  const [submitting, setSubmitting] = useState(false)
  const [refreshingVersion, setRefreshingVersion] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const currentVersion = user?.currentTermsVersion?.trim() || null

  const refreshMeFromServer = async (): Promise<string | null> => {
    setRefreshingVersion(true)
    try {
      const res = await authApi.me()
      const raw = res.data as { user?: User } | User
      const freshUser = 'user' in raw && raw.user ? raw.user : (raw as User)
      if (freshUser && typeof freshUser === 'object') {
        updateUser({
          termsAcceptedAt: freshUser.termsAcceptedAt ?? null,
          termsVersion: freshUser.termsVersion ?? null,
          currentTermsVersion: freshUser.currentTermsVersion ?? null,
        })
        return freshUser.currentTermsVersion?.trim() || null
      }
      return null
    } catch {
      return null
    } finally {
      setRefreshingVersion(false)
    }
  }

  useEffect(() => {
    if (!visible) return
    setErrorMessage(null)
    if (!currentVersion) {
      void refreshMeFromServer()
    }
  }, [visible, currentVersion])

  if (!visible) {
    return null
  }

  const openLink = (url: string) => {
    Linking.openURL(url).catch(() => {
      toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
    })
  }

  const handleAccept = async () => {
    if (submitting || refreshingVersion) return
    setErrorMessage(null)
    setSubmitting(true)

    try {
      const versionToAccept = currentVersion ?? (await refreshMeFromServer())
      if (!versionToAccept) {
        setErrorMessage('تعذّر تحميل نسخة الشروط الحالية، يرجى المحاولة مرة أخرى')
        return
      }

      const res = await termsApi.acceptTerms(versionToAccept)
      updateUser({
        termsAcceptedAt: res.data.termsAcceptedAt,
        termsVersion: res.data.termsVersion,
        currentTermsVersion: res.data.currentTermsVersion,
      })
      close()
      toastService.show({
        kind: 'success',
        title:
          reason === 'action_blocked'
            ? 'تمت الموافقة على الشروط، يمكنك الآن إعادة المحاولة'
            : 'تمت الموافقة على الشروط والأحكام',
      })
    } catch (err: unknown) {
      if (isTermsVersionMismatchError(err)) {
        await refreshMeFromServer()
        setErrorMessage(TERMS_VERSION_MISMATCH_MESSAGE_AR)
      } else {
        setErrorMessage('تعذّر حفظ موافقتك، يرجى التحقق من الاتصال والمحاولة مجدداً')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleBrowseOnly = () => {
    if (submitting) return
    dismissForBrowsing(currentVersion)
  }

  const handleLogout = async () => {
    if (submitting) return
    reset()
    await logout()
  }

  const isActionTriggered = reason === 'action_blocked'

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={handleBrowseOnly}
      testID="terms-acceptance-modal"
    >
      <View
        style={[
          s.root,
          {
            paddingTop: Math.max(insets.top, Spacing.space4),
            paddingBottom: Math.max(insets.bottom, Spacing.space4),
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={s.iconCircle}>
            <Ionicons name="document-text-outline" size={34} color={Colors.primaryStrong} />
          </View>

          <Text style={s.title} testID="terms-modal-title">
            الشروط والأحكام
          </Text>

          {currentVersion ? (
            <View style={s.versionPill} testID="terms-modal-version">
              <Text style={s.versionText}>{`الإصدار ${currentVersion}`}</Text>
            </View>
          ) : null}

          <Text style={s.description} testID="terms-modal-description">
            {isActionTriggered
              ? 'لإتمام هذا الإجراء (نشر إعلان أو محادثة أو تقييم)، يرجى الموافقة على أحدث نسخة من شروط الاستخدام وسياسة الخصوصية، ثم أعد الضغط على الإجراء للمتابعة.'
              : 'تم تحديث شروط الاستخدام وسياسة الخصوصية. يرجى مراجعتها والموافقة عليها للاستفادة من نشر الإعلانات والمحادثات والتقييمات. يمكنك أيضاً متابعة التصفح فقط.'}
          </Text>

          <View style={s.linksCard}>
            <TouchableOpacity
              style={s.linkRow}
              onPress={() => openLink(TERMS_OF_SERVICE_URL)}
              activeOpacity={0.75}
              accessibilityRole="link"
              accessibilityLabel="قراءة شروط الاستخدام"
              testID="terms-modal-terms-link"
            >
              <Ionicons name="reader-outline" size={20} color={Colors.primaryStrong} />
              <Text style={s.linkRowText}>قراءة شروط الاستخدام</Text>
              <Ionicons name="open-outline" size={16} color={Colors.textMuted} />
            </TouchableOpacity>

            <View style={s.divider} />

            <TouchableOpacity
              style={s.linkRow}
              onPress={() => openLink(PRIVACY_POLICY_URL)}
              activeOpacity={0.75}
              accessibilityRole="link"
              accessibilityLabel="قراءة سياسة الخصوصية"
              testID="terms-modal-privacy-link"
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primaryStrong} />
              <Text style={s.linkRowText}>قراءة سياسة الخصوصية</Text>
              <Ionicons name="open-outline" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {errorMessage ? (
            <View style={s.errorBanner} accessibilityRole="alert" testID="terms-modal-error">
              <Ionicons name="alert-circle" size={18} color={Colors.error} />
              <Text style={s.errorText}>{errorMessage}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={s.actions}>
          <TouchableOpacity
            style={[s.acceptBtn, (submitting || refreshingVersion) ? s.btnDisabled : null]}
            onPress={() => {
              void handleAccept()
            }}
            disabled={submitting || refreshingVersion}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="أوافق على الشروط والأحكام"
            testID="terms-accept-btn"
          >
            {submitting || refreshingVersion ? (
              <ActivityIndicator size="small" color={Colors.white} testID="terms-accept-loader" />
            ) : (
              <Text style={s.acceptBtnText}>أوافق على الشروط والأحكام</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={s.browseBtn}
            onPress={handleBrowseOnly}
            disabled={submitting}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="المتابعة للتصفح فقط"
            testID="terms-browse-btn"
          >
            <Text style={s.browseBtnText}>المتابعة للتصفح فقط</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.logoutBtn}
            onPress={() => {
              void handleLogout()
            }}
            disabled={submitting}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel="تسجيل الخروج"
            testID="terms-logout-btn"
          >
            <Text style={s.logoutBtnText}>تسجيل الخروج</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.space5,
    justifyContent: 'space-between',
  },
  scrollContent: {
    paddingTop: Spacing.space6,
    paddingBottom: Spacing.space4,
    alignItems: 'center',
    gap: Spacing.space3,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.paleMint,
    borderWidth: 1,
    borderColor: Colors.primaryBorderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...RTLText,
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 22,
    lineHeight: lineHeightFor(22),
    color: Colors.text,
    textAlign: 'center',
  },
  versionPill: {
    paddingHorizontal: Spacing.space3,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  versionText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12,
    lineHeight: lineHeightFor(12),
    color: Colors.textMuted,
    textAlign: 'center',
  },
  description: {
    ...RTLText,
    fontFamily: 'Almarai_400Regular',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text2,
    textAlign: 'center',
    paddingHorizontal: Spacing.space2,
  },
  linksCard: {
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    marginTop: Spacing.space2,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space3,
    minHeight: 52,
    paddingHorizontal: Spacing.space4,
  },
  linkRowText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  errorBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.space2,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    borderRadius: Radius.md,
    padding: Spacing.space3,
  },
  errorText: {
    ...RTLText,
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.dangerDarkText,
    textAlign: 'left',
  },
  actions: {
    gap: Spacing.space2,
    paddingTop: Spacing.space3,
  },
  acceptBtn: {
    minHeight: 50,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  acceptBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 15,
    lineHeight: lineHeightFor(15),
    color: Colors.white,
    textAlign: 'center',
  },
  browseBtn: {
    minHeight: 46,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  browseBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 14,
    lineHeight: lineHeightFor(14),
    color: Colors.text,
    textAlign: 'center',
  },
  logoutBtn: {
    minHeight: Spacing.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnText: {
    ...RTLText,
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: lineHeightFor(13),
    color: Colors.error,
    textAlign: 'center',
  },
})
