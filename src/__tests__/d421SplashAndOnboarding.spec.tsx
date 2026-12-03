import { AccessibilityInfo, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import SplashScreen, {
  SPLASH_ENTRANCE_DURATION_MS,
  SPLASH_ENTRANCE_OPACITY_INPUT,
  SPLASH_ENTRANCE_OPACITY_OUTPUT,
  SPLASH_ENTRANCE_SCALE_INPUT,
  SPLASH_ENTRANCE_SCALE_OUTPUT,
  SPLASH_LOADER_DASH_COUNT,
  SPLASH_LOGO_DISC_SIZE,
  SPLASH_LOGO_IMAGE_SIZE,
  SPLASH_TAGLINE_TEXT,
} from '../../app/index'
import OnboardingScreen, { ONBOARDING_DISC_SIZE } from '../../app/(auth)/onboarding'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { useAuthStore } from '../store/authStore'

const mockRouterReplace = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  },
}))

jest.mock('expo-image', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

jest.mock('expo-linear-gradient', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    LinearGradient: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

function collectNodesWithStyle(
  node: unknown,
  predicate: (flat: Record<string, unknown>) => boolean,
  out: Record<string, unknown>[] = []
): Record<string, unknown>[] {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const child of node) collectNodesWithStyle(child, predicate, out)
    return out
  }
  const el = node as { props?: { style?: StyleProp<ViewStyle> }; children?: unknown[] }
  if (el.props?.style) {
    const flat = StyleSheet.flatten(el.props.style) as Record<string, unknown> | undefined
    if (flat && predicate(flat)) out.push(flat)
  }
  if (Array.isArray(el.children)) {
    for (const child of el.children) collectNodesWithStyle(child, predicate, out)
  }
  return out
}

describe('D-421 Part A: SplashScreen', () => {
  let reduceMotionSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false })
    reduceMotionSpy = jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false)
  })

  afterEach(async () => {
    reduceMotionSpy.mockRestore()
    await cleanup()
    jest.useRealTimers()
  })

  it('(A7.1-A7.3) renders brand name "سوق ون" (two-tone spans, no "سوق وان"), emoji-free tagline, and 100/82 AuthLogoDisc', async () => {
    const screen = await render(<SplashScreen />)

    // A7.1: "سوق ون" with two-tone nested spans, no "سوق وان"
    const title = screen.getByTestId('splash-title')
    expect(title.props.accessibilityLabel).toBe('سوق ون')
    expect(screen.getByText('سوق')).toBeTruthy()
    expect(screen.getByText('ون')).toBeTruthy()
    expect(StyleSheet.flatten(screen.getByText('سوق').props.style).color).toBe(Colors.brandLogoBlue)
    expect(StyleSheet.flatten(screen.getByText('ون').props.style).color).toBe(Colors.brandLogoOrange)
    expect(screen.queryByText(/سوق وان/)).toBeNull()

    // A7.2: emoji-free tagline
    const tagline = screen.getByTestId('splash-tagline')
    expect(tagline.props.children).toBe(SPLASH_TAGLINE_TEXT)
    expect(tagline.props.children).toBe('منصة المركبات والخدمات الأولى في سلطنة عُمان')
    expect(String(tagline.props.children)).not.toMatch(/🇴🇲/)

    // A7.3: AuthLogoDisc logo variant 100/82
    const disc = StyleSheet.flatten(screen.getByTestId('splash-logo-disc').props.style)
    expect(disc.width).toBe(SPLASH_LOGO_DISC_SIZE)
    expect(disc.height).toBe(100)
    expect(disc.borderRadius).toBe(50)
    const img = StyleSheet.flatten(screen.getByTestId('splash-logo-disc-image').props.style)
    expect(img.width).toBe(SPLASH_LOGO_IMAGE_SIZE)
    expect(img.height).toBe(82)
  })

  it('(A7.4) drives emblem, title, and tagline under ONE shared entrance driver with exact keyframes and zero stagger', async () => {
    const screen = await render(<SplashScreen />)
    const entrance = screen.getByTestId('splash-entrance')
    expect(within(entrance).getByTestId('splash-emblem')).toBeTruthy()
    expect(within(entrance).getByTestId('splash-title')).toBeTruthy()
    expect(within(entrance).getByTestId('splash-tagline')).toBeTruthy()

    expect(SPLASH_ENTRANCE_DURATION_MS).toBe(1350)
    expect(SPLASH_ENTRANCE_SCALE_INPUT).toEqual([0, 0.667, 0.867, 1])
    expect(SPLASH_ENTRANCE_SCALE_OUTPUT).toEqual([0.4, 1.08, 0.98, 1])
    expect(SPLASH_ENTRANCE_OPACITY_INPUT).toEqual([0, 0.4667, 1])
    expect(SPLASH_ENTRANCE_OPACITY_OUTPUT).toEqual([0, 1, 1])
  })

  it('(A7.5) renders road-line loader with 7 teal dashes + 1 orange dot, LTR, visible from frame 1', async () => {
    const screen = await render(<SplashScreen />)
    const loader = screen.getByTestId('splash-loader')
    const loaderStyle = StyleSheet.flatten(loader.props.style)
    expect(loaderStyle.direction).toBe('ltr')
    expect(loaderStyle.bottom).toBe(92)
    expect(loaderStyle.opacity).toBeUndefined()

    expect(SPLASH_LOADER_DASH_COUNT).toBe(7)
    for (let i = 0; i < 7; i++) {
      const dash = StyleSheet.flatten(screen.getByTestId(`splash-loader-dash-${i}`).props.style)
      expect(dash.width).toBe(14)
      expect(dash.height).toBe(3)
      expect(dash.backgroundColor).toBe(Colors.primary)
      expect(Number(dash.opacity)).toBeGreaterThan(0)
    }

    const dot = StyleSheet.flatten(screen.getByTestId('splash-loader-dot').props.style)
    expect(dot.width).toBe(9)
    expect(dot.height).toBe(9)
    expect(dot.backgroundColor).toBe(Colors.brandLogoOrange)
  })

  it('(A7.6) renders final values immediately when reduce motion is enabled', async () => {
    reduceMotionSpy.mockResolvedValueOnce(true)
    const screen = await render(<SplashScreen />)

    await waitFor(() => {
      const entranceStyle = StyleSheet.flatten(screen.getByTestId('splash-entrance').props.style)
      expect(entranceStyle.opacity).toBe(1)
      expect(entranceStyle.transform).toEqual([{ scale: 1 }])
    })
  })
})

describe('D-421 Part B: OnboardingScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false, isGuest: false })
  })

  afterEach(async () => {
    await cleanup()
  })

  it('(B6.1-B6.5) removes decorative halos, renders 132 glassDisc, floating inset-12 hairline card, GlassButtonBar CTA, and 3 dots (active 24pt)', async () => {
    const screen = await render(<OnboardingScreen />)

    // B6.1: no decorative 180/200 halo views
    const halos = collectNodesWithStyle(
      screen.toJSON(),
      (flat) => (flat.width === 180 && flat.height === 180) || (flat.width === 200 && flat.height === 200)
    )
    expect(halos).toEqual([])

    // B6.2: floating card inset 12 from both sides, radius 28, hairline border in Colors.slateSoftBorder
    const card = StyleSheet.flatten(screen.getByTestId('onboarding-floating-card').props.style)
    expect(card.position).toBe('absolute')
    expect(card.start).toBe(Spacing.space3)
    expect(card.end).toBe(Spacing.space3)
    expect(card.borderRadius).toBe(Radius.xl)
    expect(card.borderWidth).toBe(StyleSheet.hairlineWidth)
    expect(card.borderColor).toBe(Colors.slateSoftBorder)
    expect(card.backgroundColor).toBe(Colors.surface)

    // B6.3: primary button inside GlassButtonBar
    const ctaBar = screen.getByTestId('onboarding-cta-bar')
    expect(within(ctaBar).getByTestId('onboarding-cta-btn')).toBeTruthy()
    expect(within(ctaBar).getByText('التالي')).toBeTruthy()

    // B6.4: glassDisc size 132 with slide icon
    const disc = StyleSheet.flatten(screen.getByTestId('onboarding-icon-disc').props.style)
    expect(disc.width).toBe(ONBOARDING_DISC_SIZE)
    expect(disc.height).toBe(132)
    expect(disc.borderRadius).toBe(66)
    expect(screen.getByTestId('onboarding-slide-icon').props.name).toBe('car-sport')
    expect(screen.getByTestId('onboarding-slide-icon').props.size).toBe(64)

    // B6.5: 3 dots, active 24pt, inactive 6pt
    expect(StyleSheet.flatten(screen.getByTestId('onboarding-dot-0').props.style).width).toBe(24)
    expect(StyleSheet.flatten(screen.getByTestId('onboarding-dot-1').props.style).width).toBe(6)
    expect(StyleSheet.flatten(screen.getByTestId('onboarding-dot-2').props.style).width).toBe(6)
  })

  it('(B6.6) navigates across all 3 slides, shows "ابدأ الآن" on last slide, and preserves guest/skip/login navigation', async () => {
    const screen = await render(<OnboardingScreen />)

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('سوق المركبات المتكامل في عُمان')
    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('سوق قطع الغيار والإكسسوارات')
    expect(StyleSheet.flatten(screen.getByTestId('onboarding-dot-1').props.style).width).toBe(24)
    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('تواصل مباشر وصفقات موثوقة')
    expect(screen.getByText('ابدأ الآن')).toBeTruthy()
    expect(StyleSheet.flatten(screen.getByTestId('onboarding-dot-2').props.style).width).toBe(24)

    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login')

    mockRouterReplace.mockClear()
    await fireEvent.press(screen.getByTestId('onboarding-guest-pill'))
    expect(useAuthStore.getState().isGuest).toBe(true)
    expect(mockRouterReplace).toHaveBeenCalledWith('/(tabs)')

    mockRouterReplace.mockClear()
    await fireEvent.press(screen.getByTestId('onboarding-skip-btn'))
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login')

    mockRouterReplace.mockClear()
    await fireEvent.press(screen.getByTestId('onboarding-login-link'))
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login')
  })
})
