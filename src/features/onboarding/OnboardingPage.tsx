import React, { useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View, type TextStyle, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { AppName } from '../../components/brand/AppName'
import { AppButton } from '../../components/ui/AppButton'
import { CardSystem } from '../../constants/cardSystem'
import { Colors } from '../../constants/colors'
import { Spacing } from '../../constants/spacing'
import { Typography } from '../../constants/typography'
import { useAuthStore } from '../../store/authStore'
import { markOnboardingSeen } from './onboardingStore'
import { ONBOARDING_ACTIONS, ONBOARDING_HEADS } from './onboardingTexts'
import { ContactSlide } from './slides/ContactSlide'
import { PartRequestSlide } from './slides/PartRequestSlide'
import { SectionsSlide } from './slides/SectionsSlide'

const SLIDES = [
  { ...ONBOARDING_HEADS.sections, Picture: SectionsSlide },
  { ...ONBOARDING_HEADS.parts, Picture: PartRequestSlide },
  { ...ONBOARDING_HEADS.contact, Picture: ContactSlide },
]
/** A pill is 32 high; this makes what answers the finger 44. */
const PILL_HIT_SLOP = { top: 6, bottom: 6 } as const

type Destination = '/(tabs)' | '/(auth)/login'

/** Every way out counts as having seen the introduction. */
function leaveTo(destination: Destination) {
  void markOnboardingSeen()
  router.replace(destination)
}

export function OnboardingPage() {
  const insets = useSafeAreaInsets()
  const [index, setIndex] = useState(0)
  const { title, subtitle, Picture } = SLIDES[index]
  const isLast = index === SLIDES.length - 1

  const goNext = () => {
    if (isLast) leaveTo('/(auth)/login')
    else setIndex(index + 1)
  }

  return (
    <View style={[s.page, { paddingTop: insets.top }]}>
      <TopBar />

      <View style={s.head}>
        <Text testID="onboarding-slide-title" style={s.title} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {title}
        </Text>
        <Text testID="onboarding-slide-subtitle" style={s.subtitle} maxFontSizeMultiplier={CardSystem.maxFontScale}>
          {subtitle}
        </Text>
      </View>

      {/* An example of the app, to look at: it takes no taps and a screen reader passes over it. */}
      <View
        testID="onboarding-slide"
        style={s.slide}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Picture />
      </View>

      <View style={[s.foot, { paddingBottom: Math.max(insets.bottom, Spacing.space4) }]}>
        <Dots shown={index} />
        <AppButton
          testID="onboarding-cta-btn"
          title={isLast ? ONBOARDING_ACTIONS.start : ONBOARDING_ACTIONS.next}
          onPress={goNext}
        />
        <SignInLink />
      </View>
    </View>
  )
}

/** The app's name, and the two ways past the introduction. */
function TopBar() {
  const setGuest = useAuthStore((st) => st.setGuest)
  return (
    <View style={s.topBar}>
      <AppName />
      <View style={s.topActions}>
        <Pill
          testID="onboarding-guest-pill"
          label={ONBOARDING_ACTIONS.guest}
          look={GUEST}
          onPress={() => {
            setGuest(true)
            leaveTo('/(tabs)')
          }}
        />
        <Pill testID="onboarding-skip-btn" label={ONBOARDING_ACTIONS.skip} look={SKIP} onPress={() => leaveTo('/(auth)/login')} />
      </View>
    </View>
  )
}

interface PillProps {
  testID: string
  label: string
  look: { pill: ViewStyle; text: TextStyle }
  onPress: () => void
}

function Pill({ testID, label, look, onPress }: PillProps) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      style={[s.pill, look.pill]}
      hitSlop={PILL_HIT_SLOP}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[s.pillText, look.text]} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

function Dots({ shown }: { shown: number }) {
  return (
    <View style={s.dots} testID="onboarding-dots">
      {SLIDES.map((slide, i) => (
        <View key={slide.title} testID={`onboarding-dot-${i}`} style={[s.dot, i === shown && s.dotShown]} />
      ))}
    </View>
  )
}

function SignInLink() {
  return (
    <TouchableOpacity
      testID="onboarding-login-link"
      style={s.loginTouch}
      onPress={() => leaveTo('/(auth)/login')}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${ONBOARDING_ACTIONS.haveAccount} ${ONBOARDING_ACTIONS.signIn}`}
    >
      <Text style={s.loginText} maxFontSizeMultiplier={CardSystem.maxFontScale}>
        {ONBOARDING_ACTIONS.haveAccount} <Text style={s.loginLink}>{ONBOARDING_ACTIONS.signIn}</Text>
      </Text>
    </TouchableOpacity>
  )
}

const s = StyleSheet.create({
  page: { flex: 1 },
  topBar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.space2,
    paddingHorizontal: Spacing.space4,
  },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.space2 },
  pill: {
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  guestPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.homeEdge,
  },
  skipPill: { backgroundColor: Colors.gray100Surface },
  pillText: {
    ...Typography.small.heavy,
    writingDirection: 'rtl',
  },
  guestText: { color: Colors.primaryStrong },
  skipText: { color: Colors.cardBody },
  head: {
    gap: Spacing.space1,
    paddingTop: Spacing.space2,
    paddingHorizontal: Spacing.space4,
  },
  title: {
    ...Typography.heading.heavy,
    color: Colors.primaryStrong,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  subtitle: {
    ...Typography.small.regular,
    color: Colors.cardSecondary,
    textAlign: 'left',
    writingDirection: 'rtl',
  },
  slide: {
    flex: 1,
    paddingTop: Spacing.space4,
    paddingHorizontal: Spacing.space4,
  },
  foot: {
    gap: Spacing.space3,
    paddingTop: Spacing.space4,
    paddingHorizontal: Spacing.space4,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.homeDot,
  },
  dotShown: {
    width: 20,
    backgroundColor: Colors.primaryStrong,
  },
  loginTouch: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginText: {
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  loginLink: {
    ...Typography.small.heavy,
    color: Colors.primaryStrong,
  },
})

const GUEST = { pill: s.guestPill, text: s.guestText }
const SKIP = { pill: s.skipPill, text: s.skipText }
