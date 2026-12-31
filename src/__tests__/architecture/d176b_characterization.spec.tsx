import React from 'react'
import { StyleSheet, View, Text } from 'react-native'
import { render, cleanup } from '@testing-library/react-native'
import { Colors } from '../../constants/colors'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { TopBarTokens } from '../../constants/topBarTokens'
import { WizardStickyFooter } from '../../components/ui/WizardStickyFooter'
import { Stepper } from '../../components/ui/Stepper'
import { WizardCard } from '../../components/ui/WizardCard'
import type { SellerView } from '../../types/listingDetail.types'
import type { SharedValue } from 'react-native-reanimated'

// Mock expo-blur
jest.mock('expo-blur', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    BlurView: ({ children, ...props }: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: 'mock-blur-view', ...props }, children),
  }
})

// Mock expo-glass-effect
jest.mock('expo-glass-effect', () => ({
  GlassView: (props: Record<string, unknown>) => {
    const ReactLib = require('react')
    const { View: RNView } = require('react-native')
    return ReactLib.createElement(RNView, { testID: 'mock-glass-view', ...props })
  },
  isLiquidGlassAvailable: () => false,
  isGlassEffectAPIAvailable: () => false,
}))

// Mock vector icons
jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `icon-${String(props.name)}`, ...props }),
    MaterialCommunityIcons: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: `m-icon-${String(props.name)}`, ...props }),
  }
})

// Mock router
jest.mock('expo-router', () => require('../helpers/mockExpoRouter').createExpoRouterMock({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
  router: { push: jest.fn(), back: jest.fn() },
}))

// Mock safe area
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
}))

// Mock expo-image
jest.mock('expo-image', () => {
  const ReactLib = require('react')
  const { View: RNView } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) =>
      ReactLib.createElement(RNView, { testID: 'mock-expo-image', ...props }),
  }
})

// Mock reanimated
jest.mock('react-native-reanimated', () => {
  const ReactLib = require('react')
  const { View: RNView, Text: RNText } = require('react-native')
  const ReanimatedMock = require('react-native-reanimated/mock')

  return {
    ...ReanimatedMock,
    useReducedMotion: jest.fn(() => false),
    default: {
      ...ReanimatedMock.default,
      View: (props: Record<string, unknown>) =>
        ReactLib.createElement(RNView, { testID: props.testID || 'mock-reanimated-view', ...props }),
      Text: (props: Record<string, unknown>) =>
        ReactLib.createElement(RNText, { testID: props.testID || 'mock-reanimated-text', ...props }),
      createAnimatedComponent: (comp: any) => comp,
    },
    useSharedValue: (init: any) => ({ value: init }),
    useAnimatedStyle: (cb: () => any) => cb() || {},
    useAnimatedScrollHandler: () => jest.fn(),
    interpolate: (val: number, inRange: number[], outRange: number[]) => {
      if (val <= inRange[0]) return outRange[0]
      if (val >= inRange[inRange.length - 1]) return outRange[outRange.length - 1]
      const ratio = (val - inRange[0]) / (inRange[1] - inRange[0])
      return outRange[0] + ratio * (outRange[1] - outRange[0])
    },
    Extrapolation: { CLAMP: 'clamp' },
    FadeIn: { duration: () => ({ delay: () => ({}) }), delay: () => ({ springify: () => ({}) }) },
    FadeInDown: { duration: () => ({ delay: () => ({}) }), delay: () => ({}) },
    ZoomIn: { duration: () => ({ delay: () => ({ springify: () => ({}) }) }), delay: () => ({ springify: () => ({}) }) },
  }
})

describe('D-176b Fallback Wash & Sticky Reveal Characterization Tests', () => {
  afterEach(() => {
    cleanup()
  })

  const fallbackSupport = { kind: 'blur' } as const

  describe('1. Finding 1: Fallback Wash & Blur Intensity Parity', () => {
    it('(b) WizardStickyFooter uses intensity=65 (TopBarTokens) and whiteWashBg', async () => {
      const { getByTestId } = await render(
        <WizardStickyFooter
          testID="test-wizard-footer"
          paddingBottom={20}
        >
          <Text>محتوى</Text>
        </WizardStickyFooter>
      )

      const blurView = getByTestId('mock-blur-view')
      expect(blurView.props.intensity).toBe(65)

      const washOverlay = getByTestId('test-wizard-footer-glass-glass-wash-overlay')
      const flatStyle = StyleSheet.flatten(washOverlay.props.style)
      expect(flatStyle.backgroundColor).toBe(BottomBarTokens.whiteWashBg)
    })

    it('(d) Stepper uses intensity=50 and light wash (0.08 opacity on white)', async () => {
      const { getByTestId } = await render(
        <Stepper
          currentStep={2}
          totalSteps={5}
          title="خطوة الإدخال"
          variant="light"
        />
      )

      const blurView = getByTestId('mock-blur-view')
      expect(blurView.props.intensity).toBe(50)

      const washOverlay = getByTestId('glass-surface-wash-overlay')
      const flatStyle = StyleSheet.flatten(washOverlay.props.style)
      expect(flatStyle.backgroundColor).toBe(Colors.white)
      expect(flatStyle.opacity).toBe(BottomBarTokens.lightWashOpacity) // 0.08
    })

    it('(e) WizardCard uses solid Colors.surface container without BlurView (D-367)', async () => {
      const { getByTestId, queryByTestId } = await render(
        <WizardCard
          testID="test-wizard-card"
          title="بيانات الإعلان"
        >
          <Text>حقول</Text>
        </WizardCard>
      )

      expect(queryByTestId('mock-blur-view')).toBeNull()
      const card = getByTestId('test-wizard-card')
      const flatStyle = StyleSheet.flatten(card.props.style)
      expect(flatStyle.backgroundColor).toBe(Colors.surface)
      expect(flatStyle.borderColor).toBe(Colors.border)
    })
  })

})
