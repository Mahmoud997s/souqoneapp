import React, { useState, useEffect, useCallback, useContext, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Linking,
  Platform,
  StatusBar,
  AppState,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { QueryClientContext, QueryClientProvider } from '@tanstack/react-query'
import { queryClient as appQueryClient } from '../../src/api/queryClient'
import { Colors } from '../../src/constants/colors'
import { useAuthStore } from '../../src/store/authStore'
import { toastService } from '../../src/store/toastStore'
import { usersApi } from '../../src/api/users'
import { SupportHelpButton } from '../../src/components/ui/SupportHelpButton'
import { GlassNavBar } from '../../src/components/ui/GlassNavBar'
import { DeletionScheduledBanner } from '../../src/components/profile/DeletionScheduledBanner'
import { SUPPORT_MAILTO } from '../../src/constants/support'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../src/constants/legal'
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  saveNotificationPrefs,
} from '../../src/utils/notificationPrefsStorage'
import { logWarn } from '../../src/utils/safeLog'
import { dialogService } from '../../src/store/dialogStore'
import { useHomeFeedConfig } from '../../src/features/home/hooks/useHomeFeedConfig'
import { usePersonalization } from '../../src/features/home/hooks/usePersonalization'
import type { User } from '../../src/types/auth.types'
import type {
  ProfileContactVisibilityFields,
  UserWithContactVisibility,
} from '../../src/types/profile.types'

export function resolveHasPassword(user: User | null | undefined): boolean {
  if (!user) return false
  if (typeof user.hasPassword === 'boolean') return user.hasPassword
  return user.deletionReauthMethod !== 'google' && user.deletionReauthMethod !== 'apple'
}

function getOAuthAccountNoteMeta(user: User): {
  iconName: keyof typeof Ionicons.glyphMap
  iconColor: string
  title: string
} {
  const hasGoogle = Boolean(user.hasGoogle || user.deletionReauthMethod === 'google')
  const hasApple = Boolean(user.hasApple || user.deletionReauthMethod === 'apple')
  if (hasGoogle && hasApple) {
    return {
      iconName: 'shield-checkmark-outline',
      iconColor: Colors.primary,
      title: 'حسابك مرتبط بـ Google و Apple',
    }
  }
  if (hasGoogle) {
    return {
      iconName: 'logo-google',
      iconColor: Colors.primary,
      title: 'حسابك مرتبط بـ Google',
    }
  }
  if (hasApple) {
    return {
      iconName: 'logo-apple',
      iconColor: Colors.text,
      title: 'حسابك مرتبط بـ Apple',
    }
  }
  return {
    iconName: 'shield-checkmark-outline',
    iconColor: Colors.primary,
    title: 'حسابك مرتبط بتسجيل دخول سريع',
  }
}

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap
  iconColor?: string
  title: string
  subtitle?: string
  value?: string
  hasSwitch?: boolean
  switchVal?: boolean
  switchDisabled?: boolean
  onSwitch?: (val: boolean) => void
  onPress?: () => void
  isLast?: boolean
  danger?: boolean
  accessibilityLabel?: string
  testID?: string
  switchTestID?: string
}

const SettingItem = React.memo(function SettingItem({
  icon,
  iconColor = Colors.slateBody,
  title,
  subtitle,
  value,
  hasSwitch,
  switchVal,
  switchDisabled,
  onSwitch,
  onPress,
  isLast,
  danger,
  accessibilityLabel,
  testID,
  switchTestID,
}: SettingItemProps) {
  const finalIconColor = danger ? Colors.error : iconColor
  return (
    <TouchableOpacity
      testID={testID}
      style={[s.optionRow, switchDisabled && s.optionRowDisabled]}
      disabled={hasSwitch}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole={hasSwitch ? undefined : 'button'}
      accessibilityLabel={accessibilityLabel || title}
    >
      <View style={s.optionRight}>
        <View style={[s.optionIconWrap, danger && s.optionIconWrapDanger]}>
          <Ionicons name={icon} size={18} color={finalIconColor} />
        </View>
        {subtitle ? (
          <View style={s.optionTextBlock}>
            <Text style={[s.optionTitle, danger && s.optionTitleDanger]} numberOfLines={2}>
              {title}
            </Text>
            <Text style={s.optionSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          </View>
        ) : (
          <Text style={[s.optionTitle, danger && s.optionTitleDanger]} numberOfLines={1}>
            {title}
          </Text>
        )}
      </View>

      {hasSwitch ? (
        <Switch
          testID={switchTestID}
          value={switchVal}
          disabled={switchDisabled}
          onValueChange={onSwitch}
          trackColor={{ false: Colors.slateBorderStrong, true: Colors.primary }}
          thumbColor={Platform.OS === 'android' ? (switchVal ? Colors.white : Colors.slateSubtleBg) : undefined}
        />
      ) : value ? (
        <View style={s.valRow}>
          <View style={s.badgePill}>
            <Text style={s.badgeText}>{value}</Text>
          </View>
          <Ionicons name="chevron-back" size={15} color={Colors.slateMuted} />
        </View>
      ) : (
        <Ionicons name="chevron-back" size={15} color={Colors.slateMuted} />
      )}

      {!isLast && <View style={s.optionDivider} />}
    </TouchableOpacity>
  )
})

/**
 * "الخصوصية" (smart home, phase 4): the "ads based on your interests" switch
 * and "clear my data", for an account or a guest. Shown only while the new
 * home is on; with the flag off it reads and sends nothing.
 */
function HomePrivacySection() {
  const { enabled: homeOn } = useHomeFeedConfig()
  const { personalized, isSaving, isClearing, setPersonalized, clearData } = usePersonalization({ enabled: homeOn })
  if (!homeOn) return null

  const onToggle = async (next: boolean) => {
    try {
      await setPersonalized(next)
      if (!next) {
        toastService.show({
          kind: 'success',
          title: 'تم إيقاف التخصيص',
          message: 'مسحنا اهتماماتك المسجّلة. يمكنك تشغيله في أي وقت.',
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
    <View style={s.sectionWrap} testID="settings-privacy-section">
      <Text style={s.sectionHeaderTitle}>الخصوصية</Text>
      <View style={s.cardGroup}>
        <SettingItem
          switchTestID="settings-personalization-switch"
          icon="sparkles-outline"
          iconColor={Colors.primary}
          title="إعلانات حسب اهتماماتك"
          subtitle={personalized ? 'نرتّب الإعلانات حسب ما تتصفحه وتبحث عنه' : 'متوقف. تظهر لك الإعلانات الأحدث أولاً'}
          hasSwitch
          switchVal={personalized}
          switchDisabled={isSaving}
          onSwitch={onToggle}
        />
        <SettingItem
          testID="settings-clear-my-data"
          icon="trash-outline"
          title="امسح بياناتي"
          subtitle="سجل البحث والاهتمامات فقط"
          danger
          onPress={isClearing ? undefined : onClear}
          isLast
        />
      </View>
    </View>
  )
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets()
  const contextQueryClient = useContext(QueryClientContext)
  const queryClient = contextQueryClient ?? appQueryClient
  const { logout, user, isGuest, updateUser } = useAuthStore()
  const typedUser = user as UserWithContactVisibility | null
  const [msgNotif, setMsgNotif] = useState(DEFAULT_NOTIFICATION_PREFS.msgNotif)
  const [adNotif, setAdNotif] = useState(DEFAULT_NOTIFICATION_PREFS.adNotif)
  const msgNotifRef = useRef(msgNotif)
  const adNotifRef = useRef(adNotif)
  const [osNotifDenied, setOsNotifDenied] = useState(false)
  const [showPhoneOnProfile, setShowPhoneOnProfile] = useState(
    Boolean(typedUser?.showPhoneOnProfile)
  )
  const [showWhatsappOnProfile, setShowWhatsappOnProfile] = useState(
    Boolean(typedUser?.showWhatsappOnProfile)
  )
  const hasPhone = Boolean(user?.phone?.trim())

  useEffect(() => {
    setShowPhoneOnProfile(Boolean(typedUser?.showPhoneOnProfile))
    setShowWhatsappOnProfile(Boolean(typedUser?.showWhatsappOnProfile))
  }, [typedUser?.showPhoneOnProfile, typedUser?.showWhatsappOnProfile])

  const checkOsNotificationPermission = useCallback(async () => {
    try {
      const permission = await Notifications.getPermissionsAsync()
      setOsNotifDenied(permission.status !== 'granted')
    } catch (error) {
      logWarn('SettingsScreen:CheckOsNotifPermission', error)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    loadNotificationPrefs(user?.id).then((prefs) => {
      if (mounted) {
        msgNotifRef.current = prefs.msgNotif
        adNotifRef.current = prefs.adNotif
        setMsgNotif(prefs.msgNotif)
        setAdNotif(prefs.adNotif)
      }
    })
    return () => {
      mounted = false
    }
  }, [user?.id])

  useEffect(() => {
    checkOsNotificationPermission()
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkOsNotificationPermission()
      }
    })
    return () => {
      subscription.remove()
    }
  }, [checkOsNotificationPermission])

  const handleToggleMsg = async (val: boolean) => {
    const prevVal = msgNotifRef.current
    msgNotifRef.current = val
    setMsgNotif(val)
    if (!user?.id) return
    try {
      await saveNotificationPrefs(user.id, { msgNotif: val, adNotif: adNotifRef.current })
      toastService.show({ kind: 'success', title: 'تم الحفظ', dedupeKey: 'settings-save' })
    } catch (error) {
      logWarn('SettingsScreen:SaveMsgNotif', error)
      msgNotifRef.current = prevVal
      setMsgNotif(prevVal)
      toastService.show({ kind: 'error', title: 'تعذر حفظ تفضيلات الإشعارات، حاول مرة أخرى' })
    }
  }

  const handleToggleAd = async (val: boolean) => {
    const prevVal = adNotifRef.current
    adNotifRef.current = val
    setAdNotif(val)
    if (!user?.id) return
    try {
      await saveNotificationPrefs(user.id, { msgNotif: msgNotifRef.current, adNotif: val })
      toastService.show({ kind: 'success', title: 'تم الحفظ', dedupeKey: 'settings-save' })
    } catch (error) {
      logWarn('SettingsScreen:SaveAdNotif', error)
      adNotifRef.current = prevVal
      setAdNotif(prevVal)
      toastService.show({ kind: 'error', title: 'تعذر حفظ تفضيلات الإشعارات، حاول مرة أخرى' })
    }
  }

  const handleToggleVisibility = async (
    field: keyof ProfileContactVisibilityFields,
    val: boolean
  ) => {
    if (!user || !hasPhone) return
    const prevVal =
      field === 'showPhoneOnProfile' ? showPhoneOnProfile : showWhatsappOnProfile
    const setLocal =
      field === 'showPhoneOnProfile' ? setShowPhoneOnProfile : setShowWhatsappOnProfile

    setLocal(val)
    updateUser({ [field]: val } as Partial<User>)

    try {
      const payload = { [field]: val } as Parameters<typeof usersApi.updateProfile>[0]
      const response = await usersApi.updateProfile(payload)
      const updatedUser = response?.data
      if (updatedUser && typeof updatedUser === 'object') {
        updateUser(updatedUser)
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      toastService.show({ kind: 'success', title: 'تم الحفظ', dedupeKey: 'settings-save' })
    } catch (error) {
      logWarn('SettingsScreen:ToggleContactVisibility', error)
      setLocal(prevVal)
      updateUser({ [field]: prevVal } as Partial<User>)
      toastService.show({ kind: 'error', title: 'تعذر تحديث إعدادات الظهور، حاول مرة أخرى' })
    }
  }

  const handleLogout = () => {
    toastService.confirm({
      title: 'تسجيل الخروج؟',
      message: 'هل أنت متأكد من تسجيل الخروج؟',
      intent: 'primary',
      confirmLabel: 'خروج',
      cancelLabel: 'إلغاء',
      onConfirm: async () => {
        const { loginRoute } = require('../../src/navigation/listingRoutes')
        await logout()
        toastService.show({ kind: 'success', title: 'تم تسجيل الخروج' })
        router.replace(loginRoute())
      },
    })
  }

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />

      {/* ── Fixed Top Navigation Bar ── */}
      <GlassNavBar
        title="إعدادات الحساب"
        paddingTop={insets.top}
        onBackPress={() => router.back()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          s.content,
          {
            flexGrow: 1,
            paddingTop: insets.top + 66,
            paddingBottom: Math.max(insets.bottom, 16) + 17,
          },
        ]}
      >
        {/* ── Scheduled Deletion Banner ── */}
        <DeletionScheduledBanner />

        {/* ── Section 1: Account ── */}
        <View style={s.sectionWrap}>
          <Text style={s.sectionHeaderTitle}>الحساب والأمان</Text>
          <View style={s.cardGroup}>
            <SettingItem
              icon="person-outline"
              iconColor={Colors.primary}
              title="تعديل الملف الشخصي"
              onPress={() => router.push('/profile/edit-profile' as any)}
              isLast={isGuest || !user}
            />
            {!isGuest && user && resolveHasPassword(user) && (
              <SettingItem
                testID="settings-change-password-row"
                icon="lock-closed-outline"
                iconColor={Colors.infoPrimary}
                title="تغيير كلمة المرور"
                onPress={() => router.push('/profile/change-password' as any)}
              />
            )}
            {!isGuest && user && !resolveHasPassword(user) && (() => {
              const noteMeta = getOAuthAccountNoteMeta(user)
              return (
                <View testID="settings-oauth-account-note" style={s.optionRow}>
                  <View style={s.optionRight}>
                    <View style={s.optionIconWrap}>
                      <Ionicons name={noteMeta.iconName} size={17} color={noteMeta.iconColor} />
                    </View>
                    <View style={s.oauthTextBlock}>
                      <Text style={s.optionTitle}>{noteMeta.title}</Text>
                      <Text style={s.oauthSubtitle}>
                        تسجيل الدخول يتم عبر مزود الحساب دون كلمة مرور
                      </Text>
                    </View>
                  </View>
                  <View style={s.oauthBadgePill}>
                    <Text style={s.oauthBadgeText}>متصل</Text>
                  </View>
                  <View style={s.optionDivider} />
                </View>
              )
            })()}
            {!isGuest && user && (
              <SettingItem
                testID="settings-blocked-users-row"
                icon="ban-outline"
                iconColor={Colors.error}
                title="المستخدمون المحظورون"
                onPress={() => router.push('/profile/blocked-users' as Parameters<typeof router.push>[0])}
                accessibilityLabel="المستخدمون المحظورون"
              />
            )}
            {!isGuest && user && (
              <SettingItem
                icon="trash-outline"
                title="حذف الحساب"
                danger
                onPress={() => router.push('/profile/delete-account' as any)}
                isLast
                accessibilityLabel="حذف الحساب"
              />
            )}
          </View>
        </View>

        {/* ── Section 1.5: Profile Contact Visibility ── */}
        {!isGuest && user && (
          <View style={s.sectionWrap}>
            <Text style={s.sectionHeaderTitle}>الظهور في الملف الشخصي</Text>
            <View style={s.cardGroup}>
              <SettingItem
                switchTestID="settings-show-phone-switch"
                icon="call-outline"
                iconColor={Colors.primary}
                title="إظهار رقم الاتصال"
                subtitle="يظهر رقمك لزوار ملفك الشخصي"
                hasSwitch
                switchVal={showPhoneOnProfile}
                switchDisabled={!hasPhone}
                onSwitch={(val) => handleToggleVisibility('showPhoneOnProfile', val)}
              />
              <SettingItem
                switchTestID="settings-show-whatsapp-switch"
                icon="logo-whatsapp"
                iconColor={Colors.emerald}
                title="إظهار الواتساب"
                subtitle="يظهر زر واتساب على رقمك"
                hasSwitch
                switchVal={showWhatsappOnProfile}
                switchDisabled={!hasPhone}
                onSwitch={(val) => handleToggleVisibility('showWhatsappOnProfile', val)}
                isLast={hasPhone}
              />
              {!hasPhone && (
                <View style={s.noPhoneHintRow}>
                  <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} />
                  <Text style={s.noPhoneHintText}>
                    أضف رقم هاتف في ملفك الشخصي لتفعيل هذه الخيارات
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ── Section 2: Notifications ── */}
        <View style={s.sectionWrap}>
          <Text style={s.sectionHeaderTitle}>تفضيلات الإشعارات</Text>
          <View style={s.cardGroup}>
            {osNotifDenied && (
              <View testID="settings-os-notif-banner" style={s.osBannerRow}>
                <View style={s.optionRight}>
                  <View style={s.osBannerIconWrap}>
                    <Ionicons name="notifications-off-outline" size={18} color={Colors.warning} />
                  </View>
                  <Text style={s.osBannerText}>الإشعارات متوقفة من إعدادات الجهاز</Text>
                </View>
                <TouchableOpacity
                  testID="settings-open-os-settings-btn"
                  style={s.osBannerBtn}
                  onPress={() => {
                    Linking.openSettings().catch((err) => logWarn('SettingsScreen:OpenOsSettings', err))
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={s.osBannerBtnText}>فتح الإعدادات</Text>
                </TouchableOpacity>
                <View style={s.optionDivider} />
              </View>
            )}
            <SettingItem
              switchTestID="settings-msg-notif-switch"
              icon="chatbubble-outline"
              iconColor={Colors.violetPrimary}
              title="إشعارات الرسائل والمحادثات"
              hasSwitch
              switchVal={msgNotif}
              onSwitch={handleToggleMsg}
            />
            <SettingItem
              switchTestID="settings-ad-notif-switch"
              icon="notifications-outline"
              iconColor={Colors.amberText}
              title="إشعارات الإعلانات والعروض"
              hasSwitch
              switchVal={adNotif}
              onSwitch={handleToggleAd}
              isLast
            />
          </View>
        </View>

        {/* ── Section 2.5: Privacy (smart home flag only) ── */}
        <QueryClientProvider client={queryClient}>
          <HomePrivacySection />
        </QueryClientProvider>

        {/* ── Section 3: App & Legal ── */}
        <View style={s.sectionWrap}>
          <Text style={s.sectionHeaderTitle}>معلومات التطبيق والدعم</Text>
          <View style={s.cardGroup}>
            <SettingItem
              icon="globe-outline"
              iconColor={Colors.skyPrimary}
              title="اللغة"
              value="العربية"
              onPress={() =>
                toastService.show({ kind: 'info', title: 'التطبيق متاح باللغة العربية حالياً' })
              }
            />
            <SettingItem
              icon="headset-outline"
              iconColor={Colors.emerald}
              title="الدعم الفني والمساعدة"
              onPress={() =>
                Linking.openURL(SUPPORT_MAILTO).catch(() => {
                  toastService.show({ kind: 'error', title: 'تعذر فتح تطبيق البريد' })
                })
              }
            />
            <SettingItem
              icon="document-text-outline"
              iconColor={Colors.slateText}
              title="سياسة الخصوصية"
              onPress={() =>
                Linking.openURL(PRIVACY_POLICY_URL).catch(() => {
                  toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
                })
              }
            />
            <SettingItem
              icon="information-circle-outline"
              iconColor={Colors.slateText}
              title="شروط الاستخدام"
              onPress={() =>
                Linking.openURL(TERMS_OF_SERVICE_URL).catch(() => {
                  toastService.show({ kind: 'error', title: 'تعذر فتح الرابط' })
                })
              }
              isLast
            />
          </View>
        </View>

        {/* ── Logout Button ── */}
        <View style={s.logoutWrap}>
          <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.75}>
            <Ionicons name="log-out-outline" size={19} color={Colors.error} style={{ marginEnd: 8 }} />
            <Text style={s.logoutTxt}>تسجيل الخروج</Text>
          </TouchableOpacity>
        </View>

        {/* ── Support & Help Button (Last item above version, pushed to bottom when space exists, N7) ── */}
        <View style={{ marginTop: 'auto' }}>
          <SupportHelpButton style={{ marginHorizontal: 0, marginTop: 4, marginBottom: 10 }} />

          {/* ── Version Info ── */}
          <Text testID="settings-version-label" style={s.version}>
            {`سوق ون © الإصدار ${Constants.expoConfig?.version ?? '1.0.0'}`}
          </Text>
        </View>
      </ScrollView>
    </View>
  )
}

const softShadow = Platform.select({
  ios: {
    shadowColor: Colors.slateHeading,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  android: { elevation: 1.5 },
})

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.slateSurface,
  },
  content: {
    paddingHorizontal: 16,
  },

  /* Section Styles */
  sectionWrap: {
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.slateText,
    marginBottom: 7,
    paddingHorizontal: 4,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    ...softShadow,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  optionRowDisabled: {
    opacity: 0.6,
  },
  optionTextBlock: {
    flex: 1,
    alignItems: 'flex-start',
  },
  optionSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  noPhoneHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  noPhoneHintText: {
    flex: 1,
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textMuted,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.slateSurface,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconWrapDanger: {
    backgroundColor: Colors.dangerBg,
    borderColor: Colors.dangerBorder,
  },
  optionTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.slateDark,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  optionTitleDanger: {
    color: Colors.error,
  },
  optionDivider: {
    position: 'absolute',
    bottom: 0,
    end: 14,
    start: 60,
    height: 1,
    backgroundColor: Colors.slateSubtleBg,
  },
  valRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgePill: {
    backgroundColor: Colors.slateSubtleBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.slateBorder,
  },
  badgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.slateBody,
    writingDirection: 'rtl',
  },
  oauthTextBlock: {
    flex: 1,
    alignItems: 'flex-start',
  },
  oauthSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.textMuted,
    marginTop: 2,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  oauthBadgePill: {
    backgroundColor: Colors.paleMint,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  oauthBadgeText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.primary,
    writingDirection: 'rtl',
  },
  osBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 14,
    gap: 10,
  },
  osBannerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.warningBg,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  osBannerText: {
    flex: 1,
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.text,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  osBannerBtn: {
    backgroundColor: Colors.paleMint,
    borderColor: Colors.primary,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  osBannerBtnText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.primary,
    writingDirection: 'rtl',
  },

  /* Logout */
  logoutWrap: {
    marginTop: 2,
    marginBottom: 10,
  },
  logoutBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1.5,
    borderColor: Colors.dangerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: Colors.dangerBright,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: { elevation: 2 },
    }),
  },
  logoutTxt: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 14,
    lineHeight: 20,
    color: Colors.error,
    textAlign: 'center',
    writingDirection: 'rtl',
  },

  /* Version */
  version: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 11,
    lineHeight: 15,
    color: Colors.slateMuted,
    textAlign: 'center',
    marginBottom: 4,
    writingDirection: 'rtl',
  },
})

