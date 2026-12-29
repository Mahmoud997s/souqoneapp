import React, { useEffect, useState } from 'react'
import { Linking, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { authApi } from '../../api/auth'
import { termsApi } from '../../api/terms'
import { Colors } from '../../constants/colors'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../constants/legal'
import { Radius } from '../../constants/radius'
import { RTLText } from '../../constants/rtl'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { useAuthStore } from '../../store/authStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { toastService } from '../../store/toastStore'
import { StateBlock } from '../states/StateBlock'
import { AppButton } from '../ui/AppButton'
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
  const busy = submitting || refreshingVersion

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
        <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          <StateBlock
            testID="terms-modal-state"
            art="end"
            icon="file-document-outline"
            title="الشروط والأحكام"
            text={
              isActionTriggered
                ? 'لإتمام هذا الإجراء (نشر إعلان أو محادثة أو تقييم)، يرجى الموافقة على أحدث نسخة من شروط الاستخدام وسياسة الخصوصية، ثم أعد الضغط على الإجراء للمتابعة.'
                : 'تم تحديث شروط الاستخدام وسياسة الخصوصية. يرجى مراجعتها والموافقة عليها للاستفادة من نشر الإعلانات والمحادثات والتقييمات. يمكنك أيضاً متابعة التصفح فقط.'
            }
          />

          {currentVersion ? (
            <View style={s.versionPill} testID="terms-modal-version">
              <Text style={s.versionText}>{`الإصدار ${currentVersion}`}</Text>
            </View>
          ) : null}

          <View style={s.linksCard}>
            <LegalLink
              testID="terms-modal-terms-link"
              icon="reader-outline"
              label="قراءة شروط الاستخدام"
              onPress={() => openLink(TERMS_OF_SERVICE_URL)}
            />
            <View style={s.divider} />
            <LegalLink
              testID="terms-modal-privacy-link"
              icon="shield-checkmark-outline"
              label="قراءة سياسة الخصوصية"
              onPress={() => openLink(PRIVACY_POLICY_URL)}
            />
          </View>

          {errorMessage ? (
            <Text style={s.errorText} accessibilityRole="alert" testID="terms-modal-error">
              {errorMessage}
            </Text>
          ) : null}
        </ScrollView>

        <View style={s.actions}>
          <AppButton
            testID="terms-accept-btn"
            title="أوافق على الشروط والأحكام"
            onPress={() => {
              void handleAccept()
            }}
            loading={busy}
          />
          <AppButton
            testID="terms-browse-btn"
            title="المتابعة للتصفح فقط"
            variant="outline"
            onPress={handleBrowseOnly}
            disabled={submitting}
          />
          <AppButton
            testID="terms-logout-btn"
            title="تسجيل الخروج"
            variant="ghost"
            textStyle={s.logoutText}
            onPress={() => {
              void handleLogout()
            }}
            disabled={submitting}
          />
        </View>
      </View>
    </Modal>
  )
}

interface LegalLinkProps {
  testID: string
  icon: React.ComponentProps<typeof Ionicons>['name']
  label: string
  onPress: () => void
}

/** A row that opens one of the two legal pages. */
function LegalLink({ testID, icon, label, onPress }: LegalLinkProps) {
  return (
    <TouchableOpacity
      style={s.linkRow}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="link"
      accessibilityLabel={label}
      testID={testID}
    >
      <Ionicons name={icon} size={20} color={Colors.primaryStrong} />
      <Text style={s.linkRowText}>{label}</Text>
      <Ionicons name="open-outline" size={16} color={Colors.textMuted} />
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.page,
    paddingHorizontal: Spacing.space5,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.space4,
    gap: Spacing.space3,
  },
  versionPill: {
    paddingHorizontal: Spacing.space3,
    paddingVertical: Spacing.space1,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  versionText: {
    ...RTLText,
    ...Typography.small.bold,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  linksCard: {
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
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
    ...Typography.body.bold,
    color: Colors.primaryStrong,
    textAlign: 'left',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  errorText: {
    ...RTLText,
    ...Typography.label.bold,
    color: Colors.error,
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.space2,
    paddingTop: Spacing.space3,
  },
  logoutText: {
    color: Colors.error,
  },
})
