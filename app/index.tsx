import { useEffect, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { router } from 'expo-router'
import { BrandStack } from '../src/components/brand/BrandStack'
import { Colors } from '../src/constants/colors'
import { Spacing } from '../src/constants/spacing'
import { readOnboardingSeen } from '../src/features/onboarding/onboardingStore'
import { APP_TAGLINE } from '../src/features/onboarding/onboardingTexts'
import { useAuthStore } from '../src/store/authStore'

/** D-421 Part A approved design constants (artifact-splash.dc.html). */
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
/** The start screen leaves as soon as the app is ready, and no sooner than this, so the logo is seen and not flashed. */
const SPLASH_MIN_MS = 1000

export default function SplashScreen() {
  const { isLoggedIn, setGuest } = useAuthStore()

  // Single shared entrance driver for the whole logo (zero stagger, D-421 A4)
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
    }, SPLASH_MIN_MS)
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
      {/* The whole logo enters as one, on one animation driver */}
      <View style={s.centerSection}>
        <Animated.View testID="splash-entrance" style={{ opacity: entranceOpacity, transform: [{ scale: entranceScale }] }}>
          <BrandStack tagline={APP_TAGLINE} />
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
