import { useEffect, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Linking,
  BackHandler,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Colors } from '../../src/constants/colors'
import { Spacing } from '../../src/constants/spacing'
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '../../src/constants/support'
import { AppButton } from '../../src/components/ui/AppButton'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import { GlassButtonBar } from '../../src/components/auth/GlassButtonBar'
import {
  FLOATING_BACK_BUTTON_HIT_SIZE,
  FLOATING_TOP_BAR_TOP_OFFSET,
  FloatingGlassBackButton,
} from '../../src/components/navigation/FloatingGlassTopBar'
import { useBlockedStore } from '../../src/store/blockedStore'
import { useAuthStore } from '../../src/store/authStore'
import { formatSuspensionDate } from '../../src/utils/formatSuspensionDate'

export const ACCOUNT_BLOCKED_DISC_SIZE = 100
export const ACCOUNT_BLOCKED_ICON_SIZE = 44
/** AppButton (46) + GlassButtonBar vertical padding (4 * 2) = 54pt. */
const GLASS_BAR_OUTER_HEIGHT = 46 + Spacing.space1 * 2
/** Matches artifact: support bottom 96 vs bar bottom 28 (diff 68 = 54 bar + 14 gap). */
const SUPPORT_TO_BAR_GAP = 14
const SUPPORT_BOTTOM_OVER_BAR = GLASS_BAR_OUTER_HEIGHT + SUPPORT_TO_BAR_GAP
const SUPPORT_RESERVED_HEIGHT = 60
const HERO_OPTICAL_LIFT_RATIO = 0.045

export function computeAccountBlockedBarBottom(bottomInset: number): number {
  return Math.max(bottomInset, Spacing.space4) + Spacing.space3
}

export default function AccountBlockedScreen() {
  const insets = useSafeAreaInsets()
  const { height: windowHeight } = useWindowDimensions()
  const { code, suspendedUntil, clear } = useBlockedStore()
  const logout = useAuthStore((state) => state.logout)

  const isSuspended = code === 'ACCOUNT_SUSPENDED'

  const handleReturnToLogin = useCallback(() => {
    clear()
    logout().catch(() => {})
    router.replace('/(auth)/login')
  }, [clear, logout])

  // Android hardware back button handler
  useEffect(() => {
    const onBackPress = () => {
      handleReturnToLogin()
      return true // Consume event
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress)
    return () => subscription.remove()
  }, [handleReturnToLogin])

  const handleSupportPress = () => {
    Linking.openURL(SUPPORT_MAILTO).catch(() => {})
  }

  // Determine copy and colors
  const title = isSuspended ? 'الحساب موقوف مؤقتاً' : 'تم حظر الحساب'
  const iconName = isSuspended ? 'time-outline' : 'ban-outline'
  const iconColor = isSuspended ? Colors.amberText : Colors.error

  let subtitle = 'تم حظر حسابك لمخالفة شروط الاستخدام.'
  let formattedSuspendedDate: string | null = null

  if (isSuspended) {
    const formatted = formatSuspensionDate(suspendedUntil)
    if (formatted === 'حتى إشعار آخر') {
      subtitle = 'تم إيقاف حسابك مؤقتاً حتى إشعار آخر.'
    } else {
      subtitle = 'تم إيقاف حسابك مؤقتاً. سيُعاد تفعيله تلقائياً في:'
      formattedSuspendedDate = formatted
    }
  }

  const barBottom = computeAccountBlockedBarBottom(insets.bottom)
  const supportBottom = barBottom + SUPPORT_BOTTOM_OVER_BAR
  const scrollPaddingTop =
    insets.top + FLOATING_TOP_BAR_TOP_OFFSET + FLOATING_BACK_BUTTON_HIT_SIZE + Spacing.space3
  const opticalLift = Math.round(windowHeight * HERO_OPTICAL_LIFT_RATIO)
  const scrollPaddingBottom =
    supportBottom + SUPPORT_RESERVED_HEIGHT + Spacing.space4 + opticalLift

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" />

      <FloatingGlassBackButton
        testID="account-blocked-back-btn"
        topInset={insets.top}
        onPress={handleReturnToLogin}
        accessibilityLabel="العودة لتسجيل الدخول"
      />

      <ScrollView
        style={s.scrollView}
        contentContainerStyle={[
          s.scrollContent,
          {
            paddingTop: scrollPaddingTop,
            paddingBottom: scrollPaddingBottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View testID="account-blocked-hero" style={s.hero}>
          <AuthLogoDisc
            testID="account-blocked-disc"
            variant="glassDisc"
            size={ACCOUNT_BLOCKED_DISC_SIZE}
          >
            <Ionicons
              testID="account-blocked-icon"
              name={iconName}
              size={ACCOUNT_BLOCKED_ICON_SIZE}
              color={iconColor}
            />
          </AuthLogoDisc>

          <Text style={s.heroTitle}>{title}</Text>
          <Text style={s.heroSubtitle}>{subtitle}</Text>

          {formattedSuspendedDate ? (
            <View testID="account-blocked-date-pill" style={s.datePill}>
              <Text testID="account-blocked-suspended-date" style={s.datePillText}>
                {formattedSuspendedDate}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Plain centered support text pinned above bottom bar (no box) */}
      <View
        testID="account-blocked-support"
        style={[s.supportWrap, { bottom: supportBottom }]}
      >
        <Text style={s.supportSentence}>
          للمساعدة أو الاستفسار، يمكنك التواصل مع فريق الدعم عبر:
        </Text>
        <TouchableOpacity
          onPress={handleSupportPress}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
        >
          <Text style={s.supportEmail}>{SUPPORT_EMAIL}</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Action inside GlassButtonBar */}
      <View
        testID="account-blocked-return-bar-wrap"
        style={[s.bottomBarWrap, { bottom: barBottom }]}
      >
        <GlassButtonBar testID="account-blocked-return-bar">
          <AppButton
            testID="account-blocked-return-btn"
            title="العودة لتسجيل الدخول"
            onPress={handleReturnToLogin}
            variant="primary"
          />
        </GlassButtonBar>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surfaceAlt,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.space5,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
  },
  heroTitle: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 19,
    lineHeight: 28,
    color: Colors.text,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 18,
  },
  heroSubtitle: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12.5,
    lineHeight: 20,
    color: Colors.slateSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 6,
    marginBottom: Spacing.space4,
  },
  datePill: {
    height: 30,
    paddingHorizontal: 14,
    borderRadius: 15,
    backgroundColor: Colors.orangeBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.orangeBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePillText: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.warningText,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  supportWrap: {
    position: 'absolute',
    start: Spacing.space5,
    end: Spacing.space5,
    alignItems: 'center',
    gap: 2,
  },
  supportSentence: {
    fontFamily: 'Almarai_400Regular',
    fontSize: 12,
    lineHeight: 19,
    color: Colors.slateSecondary,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  supportEmail: {
    fontFamily: 'Almarai_700Bold',
    fontSize: 13,
    lineHeight: 20,
    color: Colors.primary,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  bottomBarWrap: {
    position: 'absolute',
    start: Spacing.space5,
    end: Spacing.space5,
    zIndex: 10,
  },
})
