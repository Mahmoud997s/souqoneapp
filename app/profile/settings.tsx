import React, { useCallback, useContext, useEffect, useState } from 'react'
import { AppState, Linking, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, type Href } from 'expo-router'
import * as Notifications from 'expo-notifications'
import { QueryClientContext, QueryClientProvider } from '@tanstack/react-query'
import { queryClient as appQueryClient } from '../../src/api/queryClient'
import { useAuthStore } from '../../src/store/authStore'
import { toastService } from '../../src/store/toastStore'
import { dialogService } from '../../src/store/dialogStore'
import { useLogout } from '../../src/hooks/useLogout'
import { useAccountSwitches } from '../../src/hooks/useAccountSwitches'
import { usePersonalization } from '../../src/features/home/hooks/usePersonalization'
import { PageTitle } from '../../src/components/navigation/PageTitle'
import { AccountFooter } from '../../src/components/profile/AccountFooter'
import { DeletionScheduledBanner } from '../../src/components/profile/DeletionScheduledBanner'
import { ListCard } from '../../src/components/ui/ListCard'
import { ListRow } from '../../src/components/ui/ListRow'
import { Colors } from '../../src/constants/colors'
import { Spacing } from '../../src/constants/spacing'
import { Typography } from '../../src/constants/typography'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../src/constants/legal'
import { openSupportMail } from '../../src/utils/openSupportMail'
import { logWarn } from '../../src/utils/safeLog'
import type { User } from '../../src/types/auth.types'

const open = (path: string) => () => router.push(path as Href)

const openLink = (url: string) => () => {
  Linking.openURL(url).catch(() => {
    toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
  })
}

export function resolveHasPassword(user: User | null | undefined): boolean {
  if (!user) return false
  if (typeof user.hasPassword === 'boolean') return user.hasPassword
  return user.deletionReauthMethod !== 'google' && user.deletionReauthMethod !== 'apple'
}

function linkedAccountTitle(user: User): string {
  const hasGoogle = Boolean(user.hasGoogle || user.deletionReauthMethod === 'google')
  const hasApple = Boolean(user.hasApple || user.deletionReauthMethod === 'apple')
  if (hasGoogle && hasApple) return 'حسابك مرتبط بـ Google و Apple'
  if (hasGoogle) return 'حسابك مرتبط بـ Google'
  if (hasApple) return 'حسابك مرتبط بـ Apple'
  return 'حسابك مرتبط بتسجيل دخول سريع'
}

function AccountSection({ member }: { member: User | null }) {
  return (
    <ListCard title="الحساب والأمان" icon="shield-checkmark-outline">
      <ListRow icon="person-outline" title="تعديل الملف الشخصي" onPress={open('/profile/edit-profile')} />
      {member && resolveHasPassword(member) ? (
        <ListRow
          testID="settings-change-password-row"
          icon="lock-closed-outline"
          title="تغيير كلمة المرور"
          onPress={open('/profile/change-password')}
        />
      ) : null}
      {member && !resolveHasPassword(member) ? (
        <ListRow
          testID="settings-oauth-account-note"
          icon="shield-checkmark-outline"
          title={linkedAccountTitle(member)}
          subtitle="تسجيل الدخول يتم عبر مزود الحساب دون كلمة مرور"
          value="متصل"
        />
      ) : null}
      {member ? (
        <ListRow
          testID="settings-blocked-users-row"
          icon="ban-outline"
          title="المستخدمون المحظورون"
          onPress={open('/profile/blocked-users')}
        />
      ) : null}
    </ListCard>
  )
}

function VisibilitySection({ hasPhone }: { hasPhone: boolean }) {
  const { isOn, set } = useAccountSwitches()

  return (
    <ListCard title="الظهور في صفحتي كبائع" icon="call-outline">
      <ListRow
        switchTestID="settings-show-phone-switch"
        icon="call-outline"
        title="إظهار رقم الاتصال"
        subtitle="يظهر رقمك لزوار صفحتك"
        switchValue={isOn('showPhoneOnProfile')}
        switchDisabled={!hasPhone}
        onSwitch={(value) => set('showPhoneOnProfile', value)}
      />
      <ListRow
        switchTestID="settings-show-whatsapp-switch"
        icon="logo-whatsapp"
        title="إظهار الواتساب"
        subtitle="يظهر زر واتساب على رقمك"
        switchValue={isOn('showWhatsappOnProfile')}
        switchDisabled={!hasPhone}
        onSwitch={(value) => set('showWhatsappOnProfile', value)}
      />
      {hasPhone ? null : (
        <View style={s.hint}>
          <Text style={s.hintText}>أضف رقم هاتف لتفعيل الخيارين</Text>
          <Pressable style={s.hintLink} onPress={open('/profile/edit-profile')} accessibilityRole="button">
            <Text style={s.hintLinkText}>أضف رقمك</Text>
          </Pressable>
        </View>
      )}
    </ListCard>
  )
}

/** True while the phone itself blocks the app's notifications; read again on every return to the app. */
function useNotificationsBlocked(): boolean {
  const [isBlocked, setIsBlocked] = useState(false)

  const check = useCallback(async () => {
    try {
      const permission = await Notifications.getPermissionsAsync()
      setIsBlocked(permission.status !== 'granted')
    } catch (error) {
      logWarn('SettingsScreen:CheckOsNotifPermission', error)
    }
  }, [])

  useEffect(() => {
    check()
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') check()
    })
    return () => subscription.remove()
  }, [check])

  return isBlocked
}

function NotificationSection() {
  const { isOn, set } = useAccountSwitches()
  const isBlocked = useNotificationsBlocked()

  return (
    <ListCard title="الإشعارات" icon="notifications-outline">
      {isBlocked ? (
        <View style={s.noticeSpace}>
          <View style={s.notice} testID="settings-os-notif-banner">
            <Ionicons name="warning-outline" size={16} color={Colors.orangeDarkText} />
            <View style={s.noticeWords}>
              <Text style={s.noticeTitle}>الإشعارات متوقفة من إعدادات الجهاز</Text>
              <Pressable
                testID="settings-open-os-settings-btn"
                style={s.noticeButton}
                onPress={() => {
                  Linking.openSettings().catch((error) => logWarn('SettingsScreen:OpenOsSettings', error))
                }}
                accessibilityRole="button"
              >
                <Text style={s.noticeButtonText}>فتح الإعدادات</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
      <ListRow
        switchTestID="settings-msg-notif-switch"
        icon="chatbubble-outline"
        title="الرسائل والمحادثات"
        switchValue={isOn('pushMessagesEnabled')}
        onSwitch={(value) => set('pushMessagesEnabled', value)}
      />
      <ListRow
        switchTestID="settings-ad-notif-switch"
        icon="notifications-outline"
        title="الإعلانات والعروض"
        switchValue={isOn('pushListingsEnabled')}
        onSwitch={(value) => set('pushListingsEnabled', value)}
      />
    </ListCard>
  )
}

/**
 * "الخصوصية": the "ads based on your interests" switch
 * and "clear my data", for an account or a guest.
 */
function HomePrivacySection() {
  const { personalized, isSaving, isClearing, setPersonalized, clearData } = usePersonalization()

  const onToggle = async (next: boolean) => {
    try {
      await setPersonalized(next)
      if (!next) {
        toastService.show({
          kind: 'success',
          title: 'تم إيقاف التخصيص',
          message: 'مسحنا سجل بحثك واهتماماتك. يمكنك تشغيله في أي وقت.',
        })
      }
    } catch {
      toastService.show({ kind: 'error', title: 'تعذر حفظ الإعداد، حاول مرة أخرى' })
    }
  }

  const onClear = () => {
    dialogService.confirm(
      'مسح بياناتك؟',
      'سنمسح سجل بحثك واهتماماتك. حسابك وإعلاناتك لن تتأثر.',
      async () => {
        try {
          await clearData()
          toastService.show({ kind: 'success', title: 'تم مسح بياناتك' })
        } catch {
          toastService.show({ kind: 'error', title: 'تعذر مسح البيانات، حاول مرة أخرى' })
        }
      },
      'مسح',
      'إلغاء',
      true
    )
  }

  return (
    <ListCard title="الخصوصية" icon="lock-closed-outline" testID="settings-privacy-section">
      <ListRow
        switchTestID="settings-personalization-switch"
        icon="sparkles-outline"
        title="إعلانات حسب اهتماماتك"
        subtitle={personalized ? 'نرتّب الإعلانات حسب ما تتصفحه وتبحث عنه' : 'متوقف. ترتيب عام لا يعتمد على اهتماماتك'}
        switchValue={personalized}
        switchDisabled={isSaving}
        onSwitch={onToggle}
      />
      <ListRow
        testID="settings-clear-my-data"
        icon="trash-outline"
        title="امسح بياناتي"
        subtitle="سجل البحث والاهتمامات فقط"
        danger
        onPress={isClearing ? undefined : onClear}
      />
    </ListCard>
  )
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets()
  const queryClient = useContext(QueryClientContext) ?? appQueryClient
  const { user, isGuest } = useAuthStore()
  const handleLogout = useLogout()
  const member = isGuest ? null : user

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <PageTitle title="الإعدادات" onBack={() => router.back()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, Spacing.space4) + Spacing.space4 }]}
      >
        <DeletionScheduledBanner style={s.flush} />

        <AccountSection member={member} />
        {member ? <VisibilitySection hasPhone={Boolean(member.phone?.trim())} /> : null}
        {member ? <NotificationSection /> : null}

        <QueryClientProvider client={queryClient}>
          <HomePrivacySection />
        </QueryClientProvider>

        <ListCard title="عن التطبيق" icon="information-circle-outline">
          <ListRow icon="help-circle-outline" title="الدعم الفني والمساعدة" onPress={openSupportMail} />
          <ListRow icon="document-text-outline" title="سياسة الخصوصية" onPress={openLink(PRIVACY_POLICY_URL)} />
          <ListRow icon="information-circle-outline" title="شروط الاستخدام" onPress={openLink(TERMS_OF_SERVICE_URL)} />
        </ListCard>

        <AccountFooter onLogout={member ? handleLogout : undefined}>
          {member ? (
            <Pressable style={s.deleteLink} onPress={open('/profile/delete-account')} accessibilityRole="button">
              <Text style={s.deleteText}>حذف الحساب</Text>
            </Pressable>
          ) : null}
        </AccountFooter>
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Spacing.space4, paddingTop: Spacing.space1, gap: Spacing.space3 },
  flush: { marginBottom: 0 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space3, minHeight: 56 },
  hintText: { flex: 1, ...Typography.small.regular, color: Colors.cardSecondary, textAlign: 'left', writingDirection: 'rtl' },
  hintLink: { minHeight: Spacing.touch, justifyContent: 'center' },
  hintLinkText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
  noticeSpace: { paddingTop: Spacing.space1, paddingBottom: Spacing.space2 },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.space2,
    padding: Spacing.space3,
    borderRadius: 12,
    backgroundColor: Colors.orangeBg,
  },
  noticeWords: { flex: 1, alignItems: 'flex-start', gap: Spacing.space2 },
  noticeTitle: { ...Typography.label.bold, color: Colors.orangeDarkText, textAlign: 'left', writingDirection: 'rtl' },
  noticeButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: Spacing.space4,
    borderRadius: 10,
    backgroundColor: Colors.surface,
  },
  noticeButtonText: { ...Typography.label.bold, color: Colors.primaryStrong, writingDirection: 'rtl' },
  deleteLink: { minHeight: Spacing.touch, alignItems: 'center', justifyContent: 'center' },
  deleteText: { ...Typography.label.bold, color: Colors.error, writingDirection: 'rtl' },
})
