import { useEffect, useRef } from 'react'
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { AuthLogoDisc } from '../src/components/auth/AuthLogoDisc'
import { AUTH_CLASS_PRESETS } from '../src/components/auth/authLayoutMetrics'
import { AUTH_COPY } from '../src/constants/authMessages'
import { useAuthStore } from '../src/store/authStore'
import { Colors } from '../src/constants/colors'

const { height } = Dimensions.get('window')

export default function SplashScreen() {
  const { isLoggedIn } = useAuthStore()
  
  const spinAnim = useRef(new Animated.Value(0)).current
  const logoScale = useRef(new Animated.Value(0.5)).current
  const logoOpacity = useRef(new Animated.Value(0)).current
  const textTranslateY = useRef(new Animated.Value(20)).current
  const textOpacity = useRef(new Animated.Value(0)).current
  const spinnerOpacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    // 1. Entrance Animations Sequence
    const entranceAnim = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 40,
          friction: 6,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        })
      ]),
      Animated.parallel([
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        })
      ]),
      Animated.timing(spinnerOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      })
    ]);
    
    entranceAnim.start()

    // 2. Continuous Spin Animation
    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    
    spinLoop.start()

    // Cleanup animations on unmount to prevent native driver crashes!
    return () => {
      entranceAnim.stop()
      spinLoop.stop()
    }
  }, [])

  useEffect(() => {
    let isMounted = true;
    const t = setTimeout(() => {
      if (isMounted) {
        router.replace(isLoggedIn ? '/(tabs)' : '/(auth)/onboarding')
      }
    }, 2500)
    return () => {
      isMounted = false;
      clearTimeout(t)
    }
  }, [isLoggedIn])

  const rotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  })

  return (
    <LinearGradient colors={[Colors.white, Colors.surfaceAlt]} locations={[0, 1]} style={s.container}>
      {/* Center Logo Section */}
      <View style={s.centerSection}>
        <Animated.View style={[s.logoContainer, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <AuthLogoDisc
            variant="logo"
            size={AUTH_CLASS_PRESETS.regular.logoDiscSize}
            imageSize={AUTH_CLASS_PRESETS.regular.logoImageSize}
            accessibilityLabel={AUTH_COPY.common.brandName}
            testID="splash-logo-disc"
          />
        </Animated.View>

        <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textTranslateY }], alignItems: 'center', marginTop: 12 }}>
          <Text style={s.brandTitle}>سوق وان</Text>
          <Text style={s.tagline}>منصة المركبات والخدمات الأولى في سلطنة عُمان 🇴🇲</Text>
        </Animated.View>
      </View>

      {/* Bottom Spinner Section */}
      <View style={s.bottomSection}>
        <Animated.View style={[s.spinWrap, { opacity: spinnerOpacity }]}>
          <Animated.View style={[s.spinner, { transform: [{ rotate }] }]} />
        </Animated.View>
      </View>
    </LinearGradient>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface },
  centerSection: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 2,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: 'Almarai_800ExtraBold',
    fontSize: 22,
    lineHeight: 30,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 4,
  },
  tagline: {
    fontFamily: 'Almarai_700Bold', 
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 260,
  },
  bottomSection: {
    position: 'absolute',
    bottom: height * 0.12,
    alignItems: 'center',
    zIndex: 3,
    width: '100%',
  },
  spinWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: Colors.border,
    borderTopColor: Colors.primary,
  },
})
