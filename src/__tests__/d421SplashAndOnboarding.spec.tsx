import { AccessibilityInfo, Dimensions, StyleSheet } from 'react-native'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import SplashScreen, {
  SPLASH_ENTRANCE_DURATION_MS,
  SPLASH_ENTRANCE_OPACITY_INPUT,
  SPLASH_ENTRANCE_OPACITY_OUTPUT,
  SPLASH_ENTRANCE_SCALE_INPUT,
  SPLASH_ENTRANCE_SCALE_OUTPUT,
  SPLASH_LOADER_DASH_COUNT,
} from '../../app/index'
import OnboardingScreen from '../../app/(auth)/onboarding'
import { Colors } from '../constants/colors'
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

jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Ionicons: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

describe('D-421 Part A: SplashScreen', () => {
  let reduceMotionSpy: jest.SpyInstance
  const testWindow = Dimensions.get('window')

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
    Dimensions.set({ window: testWindow })
    jest.useRealTimers()
  })

  it('(A7.1-A7.4) enters the whole logo (emblem, name picture, line under it) on ONE driver with exact keyframes', async () => {
    const screen = await render(<SplashScreen />)
    const entrance = within(screen.getByTestId('splash-entrance'))
    expect(entrance.getByTestId('brand-emblem').props.source).toBe(require('../../assets/images/auth-logo-ring.png'))
    expect(entrance.getByRole('header', { name: 'سوق ون' }).props.source).toBe(
      require('../../assets/images/home/app-name.png'),
    )
    expect(entrance.getByText('منصة السيارات والمعدات الأولى في سلطنة عُمان')).toBeTruthy()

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

  it.each([
    [749, 72],
    [750, 101],
  ])('(A7.7) on a screen %i high draws the emblem %i wide', async (height, emblem) => {
    Dimensions.set({ window: { ...testWindow, height } })
    const screen = await render(<SplashScreen />)

    expect(StyleSheet.flatten(screen.getByTestId('brand-emblem').parent?.props.style).width).toBe(emblem)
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
  /** The slides' examples are kept from screen readers, so they are read as drawn. */
  const DRAWN = { includeHiddenElements: true }

  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false, isGuest: false })
  })

  afterEach(async () => {
    await cleanup()
  })

  async function toSlide(screen: Awaited<ReturnType<typeof render>>, number: number) {
    for (let next = 1; next < number; next++) await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))
  }

  const dotWidths = (screen: Awaited<ReturnType<typeof render>>) =>
    [0, 1, 2].map((i) => StyleSheet.flatten(screen.getByTestId(`onboarding-dot-${i}`).props.style).width)

  it.each([
    ['every section of the app', 1, [20, 6, 6], ['سيارات', 'باصات', 'معدات', 'قطع غيار', 'خدمات', 'المشغلين']],
    [
      'a wanted part and what sellers answered',
      2,
      [6, 20, 6],
      ['مطلوب', 'أقراص فرامل ومساعدين لاندكروزر', 'متوفر عندي أصلي بـ 65 ر.ع', 'عندي مستعمل نظيف بـ 30 ر.ع'],
    ],
    [
      'a chat about a car, promising traders without calling them verified',
      3,
      [6, 6, 20],
      [
        'معرض السيب',
        'تويوتا لاندكروزر GXR',
        '24,900 ر.ع',
        'السلام عليكم، السيارة لسه متوفرة؟',
        'دردشة فورية ومفاوضات آمنة مع المشترين والتجار',
      ],
    ],
  ])('(B6.1-B6.3) shows %s on slide %i', async (_what, number, dots, words) => {
    const screen = await render(<OnboardingScreen />)

    await toSlide(screen, number)

    for (const text of words) expect(screen.getByText(text, DRAWN)).toBeTruthy()
    expect(dotWidths(screen)).toEqual(dots)
  })

  it('(B6.4) keeps the examples from fingers and screen readers', async () => {
    const screen = await render(<OnboardingScreen />)

    const slide = screen.getByTestId('onboarding-slide', DRAWN)

    expect(slide.props.pointerEvents).toBe('none')
    expect(screen.queryByText('سيارات')).toBeNull()
  })

  it('(B6.6) navigates across all 3 slides, shows "ابدأ الآن" on last slide, and preserves guest/skip/login navigation', async () => {
    const screen = await render(<OnboardingScreen />)

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('سوق المركبات المتكامل في عُمان')
    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('سوق قطع الغيار والإكسسوارات')
    await fireEvent.press(screen.getByTestId('onboarding-cta-btn'))

    expect(screen.getByTestId('onboarding-slide-title').props.children).toBe('تواصل مباشر وصفقات موثوقة')
    expect(screen.getByText('ابدأ الآن')).toBeTruthy()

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
