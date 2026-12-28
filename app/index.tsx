import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { AuthLogoDisc } from '../src/components/auth/AuthLogoDisc'
import { AUTH_COPY } from '../src/constants/authMessages'
import { Colors } from '../src/constants/colors'
import { Spacing } from '../src/constants/spacing'
import { Typography } from '../src/constants/typography'
import { readOnboardingSeen } from '../src/features/onboarding/onboardingStore'
import { useAuthStore } from '../src/store/authStore'

/** D-421 Part A approved design constants (artifact-splash.dc.html). */
export const SPLASH_LOGO_DISC_SIZE = 100
export const SPLASH_LOGO_IMAGE_SIZE = 82
export const SPLASH_ENTRANCE_DURATION_MS = 1350
export const SPLASH_ENTRANCE_SCALE_INPUT = [0, 0.667, 0.867, 1] as const
export const SPLASH_ENTRANCE_SCALE_OUTPUT = [0.4, 1.08, 0.98, 1] as const
export const SPLASH_ENTRANCE_OPACITY_INPUT = [0, 0.4667, 1] as const
export const SPLASH_ENTRANCE_OPACITY_OUTPUT = [0, 1, 1] as const
export const SPLASH_LOADER_DASH_COUNT = 7
const SPLASH_LOADER_DASH_STAGGER_MS = 150
const SPLASH_LOADER_CYCLE_MS = 1400
const SPLASH_LOADER_DASH_PHASE_MS = 490
const SPLASH_LOADER_DASH_REST_MS = SPLASH_LOADER_CYCLE_MS - SPLASH_LOADER_DASH_PHASE_MS * 2
const SPLASH_LOADER_DASH_BASE_OPACITY = 0.15
const SPLASH_LOADER_BOTTOM_OFFSET = 92
const SPLASH_CONTENT_OPTICAL_BOTTOM_PAD = 60
const SPLASH_HANDOFF_DELAY_MS = 2500

const SPLASH_BRAND_PART_1 = 'سوق'
const SPLASH_BRAND_PART_2 = 'ون'
export const SPLASH_TAGLINE_TEXT = 'منصة المركبات والخدمات الأولى في سلطنة عُمان'

export default function SplashScreen() {
  const { isLoggedIn, setGuest } = useAuthStore()

  // Single shared entrance driver for emblem, brand wordmark, and tagline (zero stagger, D-421 A4)
  const entranceProgress = useRef(new Animated.Value(0)).current
  const dashOpacities = useRef(
    Array.from({ length: SPLASH_LOADER_DASH_COUNT }, () => new Animated.Value(SPLASH_LOADER_DASH_BASE_OPACITY))
  ).current
  const dotScale = useRef(new Animated.Value(1)).current

  useEffect(() => {
    let active = true
    let entranceAnim: Animated.CompositeAnimation | null = null
    const loaderAnims: Animated.CompositeAnimation[] = []

    const startAnimations = (reduceMotion: boolean) => {
      if (!active) return
      if (reduceMotion) {
        entranceProgress.setValue(1)
        dashOpacities.forEach((v) => v.setValue(1))
        dotScale.setValue(1)
        return
      }

      entranceAnim = Animated.timing(entranceProgress, {
        toValue: 1,
        duration: SPLASH_ENTRANCE_DURATION_MS,
        easing: Easing.bezier(0.2, 0.9, 0.3, 1),
        useNativeDriver: true,
      })
      entranceAnim.start()

      dashOpacities.forEach((val, idx) => {
        const anim = Animated.sequence([
          Animated.delay(idx * SPLASH_LOADER_DASH_STAGGER_MS),
          Animated.loop(
            Animated.sequence([
              Animated.timing(val, {
                toValue: 1,
                duration: SPLASH_LOADER_DASH_PHASE_MS,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.timing(val, {
                toValue: SPLASH_LOADER_DASH_BASE_OPACITY,
                duration: SPLASH_LOADER_DASH_PHASE_MS,
                easing: Easing.inOut(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.delay(SPLASH_LOADER_DASH_REST_MS),
            ])
          ),
        ])
        loaderAnims.push(anim)
        anim.start()
      })

      const dotAnim = Animated.loop(
        Animated.sequence([
          Animated.timing(dotScale, {
            toValue: 1.35,
            duration: SPLASH_LOADER_CYCLE_MS / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(dotScale, {
            toValue: 1,
            duration: SPLASH_LOADER_CYCLE_MS / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
      loaderAnims.push(dotAnim)
      dotAnim.start()
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then(startAnimations)
      .catch(() => startAnimations(false))

    return () => {
      active = false
      entranceAnim?.stop()
      loaderAnims.forEach((anim) => anim.stop())
    }
  }, [dashOpacities, dotScale, entranceProgress])

  useEffect(() => {
    let isMounted = true
    const onboardingSeen = readOnboardingSeen()
    const t = setTimeout(async () => {
      const isReturningVisitor = !isLoggedIn && (await onboardingSeen)
      if (!isMounted) return
      if (isReturningVisitor) setGuest(true)
      router.replace(isLoggedIn || isReturningVisitor ? '/(tabs)' : '/(auth)/onboarding')
    }, SPLASH_HANDOFF_DELAY_MS)
    return () => {
      isMounted = false
      clearTimeout(t)
    }
  }, [isLoggedIn, setGuest])

  const entranceScale = entranceProgress.interpolate({
    inputRange: [...SPLASH_ENTRANCE_SCALE_INPUT],
    outputRange: [...SPLASH_ENTRANCE_SCALE_OUTPUT],
  })

  const entranceOpacity = entranceProgress.interpolate({
    inputRange: [...SPLASH_ENTRANCE_OPACITY_INPUT],
    outputRange: [...SPLASH_ENTRANCE_OPACITY_OUTPUT],
    extrapolate: 'clamp',
  })

  return (
    <View style={s.container}>
      {/* Unified Center Brand Section (emblem + wordmark + tagline share one animation driver) */}
      <View style={s.centerSection}>
        <Animated.View
          testID="splash-entrance"
          style={[
            s.entranceGroup,
            {
              opacity: entranceOpacity,
              transform: [{ scale: entranceScale }],
            },
          ]}
        >
          <View testID="splash-emblem">
            <AuthLogoDisc
              variant="logo"
              size={SPLASH_LOGO_DISC_SIZE}
              imageSize={SPLASH_LOGO_IMAGE_SIZE}
              accessibilityLabel={AUTH_COPY.common.brandName}
              testID="splash-logo-disc"
            />
          </View>

          <Text
            testID="splash-title"
            style={s.brandTitle}
            accessibilityLabel={AUTH_COPY.common.brandName}
          >
            <Text style={s.brandWordBlue}>{SPLASH_BRAND_PART_1}</Text>
            {' '}
            <Text style={s.brandWordOrange}>{SPLASH_BRAND_PART_2}</Text>
          </Text>

          <Text testID="splash-tagline" style={s.tagline}>
            {SPLASH_TAGLINE_TEXT}
          </Text>
        </Animated.View>
      </View>

      {/* Road-Line Loader (7 teal dashes + 1 pulsing orange dot, strictly LTR, always visible) */}
      <View testID="splash-loader" style={s.loaderRow}>
        {dashOpacities.map((opacity, i) => (
          <Animated.View
            key={i}
            testID={`splash-loader-dash-${i}`}
            style={[s.loaderDash, { opacity }]}
          />
        ))}
        <Animated.View
          testID="splash-loader-dot"
          style={[s.loaderDot, { transform: [{ scale: dotScale }] }]}
        />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.space6,
    paddingBottom: SPLASH_CONTENT_OPTICAL_BOTTOM_PAD,
  },
  entranceGroup: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    marginTop: 10,
    ...Typography.large.bold,
    letterSpacing: 0,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  brandWordBlue: {
    color: Colors.brandLogoBlue,
  },
  brandWordOrange: {
    color: Colors.brandLogoOrange,
  },
  tagline: {
    marginTop: Spacing.space1,
    ...Typography.small.regular,
    color: Colors.textMuted,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  loaderRow: {
    position: 'absolute',
    bottom: SPLASH_LOADER_BOTTOM_OFFSET,
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    gap: Spacing.space2,
  },
  loaderDash: {
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  loaderDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Colors.brandLogoOrange,
    marginLeft: 2,
  },
})
