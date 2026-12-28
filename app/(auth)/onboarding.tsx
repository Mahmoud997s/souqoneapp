import { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { AuthLogoDisc } from '../../src/components/auth/AuthLogoDisc'
import {
  GLASS_BUTTON_BAR_BORDER_COLOR,
  GLASS_BUTTON_BAR_BORDER_WIDTH,
  GlassButtonBar,
} from '../../src/components/auth/GlassButtonBar'
import { AppButton } from '../../src/components/ui/AppButton'
import { Colors } from '../../src/constants/colors'
import { Radius } from '../../src/constants/radius'
import { RTLText } from '../../src/constants/rtl'
import { SECTION_NAMES } from '../../src/constants/sectionNames'
import { Shadows } from '../../src/constants/shadows'
import { Spacing } from '../../src/constants/spacing'
import { Fonts, Typography } from '../../src/constants/typography'
import { markOnboardingSeen } from '../../src/features/onboarding/onboardingStore'
import { useAuthStore } from '../../src/store/authStore'

/** D-421 Part B approved design constants (artifact-onb1/2/3.dc.html). */
export const ONBOARDING_DISC_SIZE = 132
const ONBOARDING_ICON_SIZE = 64
const ONBOARDING_SLIDE_BOTTOM_RESERVE = 210
const ONBOARDING_TITLE_TOP_GAP = 28
const ONBOARDING_SUBTITLE_MAX_WIDTH = 290
const ONBOARDING_GUEST_PILL_HEIGHT = 36
const ONBOARDING_GUEST_PILL_RADIUS = 18
const ONBOARDING_CARD_PADDING_TOP = 22
const ONBOARDING_DOTS_MARGIN_BOTTOM = 18

const SLIDES = [
  {
    key: '1',
    icon: 'car-sport' as const,
    title: 'سوق المركبات المتكامل في عُمان',
    subtitle: `${SECTION_NAMES.cars}، ${SECTION_NAMES.buses}، و${SECTION_NAMES.equipment} في مكان واحد`,
  },
  {
    key: '2',
    icon: 'construct' as const,
    title: 'سوق قطع الغيار والإكسسوارات',
    subtitle: 'اطلب واعثر على قطع الغيار الأصلية والمستعملة بكل سهولة',
  },
  {
    key: '3',
    icon: 'chatbubbles' as const,
    title: 'تواصل مباشر وصفقات موثوقة',
    subtitle: 'دردشة فورية ومفاوضات آمنة مع المشترين والتجار الموثقين',
  },
]

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets()
  const setGuest = useAuthStore((st) => st.setGuest)
  const [index, setIndex] = useState(0)
  const slide = SLIDES[index]

  /** Every way out counts as having seen the introduction. */
  const leaveTo = (destination: '/(tabs)' | '/(auth)/login') => {
    void markOnboardingSeen()
    router.replace(destination)
  }

  const goNext = () => {
    if (index < SLIDES.length - 1) setIndex(index + 1)
    else leaveTo('/(auth)/login')
  }

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <View style={s.topBar}>
        <TouchableOpacity
          testID="onboarding-guest-pill"
          onPress={() => {
            setGuest(true)
            leaveTo('/(tabs)')
          }}
          style={s.guestPill}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="المتابعة كزائر"
        >
          <Text style={s.guestPillTxt}>المتابعة كزائر</Text>
          <Ionicons name="arrow-back-outline" size={16} color={Colors.primaryStrong} />
        </TouchableOpacity>

        <TouchableOpacity
          testID="onboarding-skip-btn"
          onPress={() => leaveTo('/(auth)/login')}
          style={s.skipBtn}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="تخطي"
        >
          <Text style={s.skipTxt}>تخطي</Text>
        </TouchableOpacity>
      </View>

      <View style={s.slide}>
        <AuthLogoDisc variant="glassDisc" size={ONBOARDING_DISC_SIZE} testID="onboarding-icon-disc">
          <Ionicons
            testID="onboarding-slide-icon"
            name={slide.icon}
            size={ONBOARDING_ICON_SIZE}
            color={Colors.primary}
          />
        </AuthLogoDisc>

        <View style={s.textWrap}>
          <Text testID="onboarding-slide-title" style={s.slideTitle}>
            {slide.title}
          </Text>
          <Text testID="onboarding-slide-subtitle" style={s.slideSubtitle}>
            {slide.subtitle}
          </Text>
        </View>
      </View>

      <View
        testID="onboarding-floating-card"
        style={[
          s.floatingCard,
          { bottom: Math.max(insets.bottom, Spacing.space4) },
        ]}
      >
        <View style={s.dots} testID="onboarding-dots">
          {SLIDES.map((item, i) => (
            <View
              key={item.key}
              testID={`onboarding-dot-${i}`}
              style={[s.dot, i === index ? s.dotActive : s.dotInactive]}
            />
          ))}
        </View>

        <GlassButtonBar testID="onboarding-cta-bar">
          <AppButton
            testID="onboarding-cta-btn"
            title={index === SLIDES.length - 1 ? 'ابدأ الآن' : 'التالي'}
            onPress={goNext}
          />
        </GlassButtonBar>

        <TouchableOpacity
          testID="onboarding-login-link"
          style={s.loginTouch}
          onPress={() => leaveTo('/(auth)/login')}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="لديك حساب بالفعل؟ تسجيل الدخول"
        >
          <Text style={s.loginTxt}>
            لديك حساب بالفعل؟{'  '}
            <Text style={s.loginLink}>تسجيل الدخول</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.space5,
    paddingTop: Spacing.space2,
  },
  guestPill: {
    height: ONBOARDING_GUEST_PILL_HEIGHT,
    paddingHorizontal: 14,
    borderRadius: ONBOARDING_GUEST_PILL_RADIUS,
    backgroundColor: Colors.paleMint,
    borderWidth: GLASS_BUTTON_BAR_BORDER_WIDTH,
    borderColor: Colors.primaryBorderLight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  guestPillTxt: {
    ...RTLText,
    ...Typography.body.bold,
    color: Colors.primaryStrong,
  },
  skipBtn: {
    padding: Spacing.space2,
    borderRadius: Radius.pill,
  },
  skipTxt: {
    ...RTLText,
    ...Typography.body.bold,
    color: Colors.textMuted,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space5,
    paddingBottom: ONBOARDING_SLIDE_BOTTOM_RESERVE,
  },
  textWrap: {
    marginTop: ONBOARDING_TITLE_TOP_GAP,
    alignItems: 'center',
    gap: Spacing.space2,
  },
  slideTitle: {
    ...RTLText,
    ...Typography.large.heavy,
    color: Colors.text,
    textAlign: 'center',
  },
  slideSubtitle: {
    ...RTLText,
    ...Typography.body.regular,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: ONBOARDING_SUBTITLE_MAX_WIDTH,
  },
  floatingCard: {
    position: 'absolute',
    start: Spacing.space3,
    end: Spacing.space3,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: GLASS_BUTTON_BAR_BORDER_WIDTH,
    borderColor: GLASS_BUTTON_BAR_BORDER_COLOR,
    paddingTop: ONBOARDING_CARD_PADDING_TOP,
    paddingHorizontal: Spacing.space4,
    paddingBottom: Spacing.space5,
    ...Shadows.card,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: ONBOARDING_DOTS_MARGIN_BOTTOM,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  dotInactive: {
    width: 6,
    backgroundColor: Colors.border,
  },
  loginTouch: {
    marginTop: Spacing.space4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginTxt: {
    ...RTLText,
    ...Typography.body.regular,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  loginLink: {
    fontFamily: Fonts.bold,
    color: Colors.orangeDeep,
  },
})
