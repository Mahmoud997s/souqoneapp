import { StyleSheet, Text } from 'react-native'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import SplashScreen from '../../app/index'
import { AuthScreenShell } from '../components/auth/AuthScreenShell'
import {
  GLASS_BUTTON_BAR_BORDER_COLOR,
  GLASS_BUTTON_BAR_BORDER_WIDTH,
  GlassButtonBar,
} from '../components/auth/GlassButtonBar'
import { AUTH_CLASS_PRESETS } from '../components/auth/authLayoutMetrics'
import {
  FLOATING_TOP_BAR_HEIGHT,
  FLOATING_TOP_BAR_RADIUS,
  getFloatingTopBarContentPaddingTop,
} from '../components/navigation/FloatingGlassTopBar'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { useAuthStore } from '../store/authStore'

const mockRouterReplace = jest.fn()
const mockRouterBack = jest.fn()

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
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

describe('D-420 Auth Polish (Items 2, 3, 4)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false })
  })

  afterEach(async () => {
    await cleanup()
    jest.useRealTimers()
  })

  it('(Item 2) GlassButtonBar uses hairline border width and lighter Colors.slateSoftBorder token', async () => {
    const screen = await render(
      <GlassButtonBar testID="polish-bar">
        <Text>زر</Text>
      </GlassButtonBar>
    )

    const outer = StyleSheet.flatten(screen.getByTestId('polish-bar').props.style)
    expect(outer.borderWidth).toBe(StyleSheet.hairlineWidth)
    expect(outer.borderWidth).toBe(GLASS_BUTTON_BAR_BORDER_WIDTH)
    expect(outer.borderColor).toBe(Colors.slateSoftBorder)
    expect(outer.borderColor).toBe(GLASS_BUTTON_BAR_BORDER_COLOR)
    expect(outer.padding).toBe(Spacing.space1)
    expect(outer.borderRadius).toBe(Radius.lg)
  })

  it('(Item 3) AuthScreenShell renders FloatingGlassTopBar (44pt height, radius 22, centered title, back "رجوع") and clears it in scroll padding', async () => {
    const onBack = jest.fn()
    const screen = await render(
      <AuthScreenShell testID="polish-shell" topBarTitle="استعادة الحساب" onBackPress={onBack}>
        <Text testID="polish-body">محتوى</Text>
      </AuthScreenShell>
    )

    const bar = screen.getByTestId('polish-shell-top-bar')
    const barStyle = StyleSheet.flatten(bar.props.style)
    expect(barStyle.position).toBe('absolute')
    expect(barStyle.height).toBe(FLOATING_TOP_BAR_HEIGHT)
    expect(barStyle.height).toBe(44)
    expect(barStyle.borderRadius).toBe(FLOATING_TOP_BAR_RADIUS)
    expect(barStyle.borderRadius).toBe(22)
    expect(screen.getByTestId(/^polish-shell-top-bar-surface-glass/)).toBeTruthy()
    expect(screen.getByTestId('polish-shell-top-bar-spacer')).toBeTruthy()

    const titleNode = screen.getByText('استعادة الحساب')
    expect(StyleSheet.flatten(titleNode.props.style).textAlign).toBe('center')

    const backBtn = screen.getByTestId('polish-shell-top-bar-back')
    expect(backBtn.props.accessibilityLabel).toBe('رجوع')
    await fireEvent.press(backBtn)
    expect(onBack).toHaveBeenCalledTimes(1)

    const scroll = screen.getByTestId('polish-shell-scroll')
    const scrollStyle = StyleSheet.flatten(scroll.props.contentContainerStyle)
    expect(scrollStyle.paddingTop).toBe(getFloatingTopBarContentPaddingTop(0))
  })

  it('(Item 4) SplashScreen renders AuthLogoDisc logo variant with login regular sizes (92 disc / 76 ring) and keeps navigation timer', async () => {
    jest.useFakeTimers()
    const screen = await render(<SplashScreen />)

    const disc = screen.getByTestId('splash-logo-disc')
    const discStyle = StyleSheet.flatten(disc.props.style)
    expect(discStyle.width).toBe(AUTH_CLASS_PRESETS.regular.logoDiscSize)
    expect(discStyle.height).toBe(AUTH_CLASS_PRESETS.regular.logoDiscSize)
    expect(discStyle.borderRadius).toBe(AUTH_CLASS_PRESETS.regular.logoDiscSize / 2)
    expect(screen.getByTestId(/^splash-logo-disc-surface-glass/)).toBeTruthy()

    const img = screen.getByTestId('splash-logo-disc-image')
    const imgStyle = StyleSheet.flatten(img.props.style)
    expect(imgStyle.width).toBe(AUTH_CLASS_PRESETS.regular.logoImageSize)
    expect(imgStyle.height).toBe(AUTH_CLASS_PRESETS.regular.logoImageSize)

    expect(screen.getByText('سوق وان')).toBeTruthy()

    await act(async () => {
      jest.advanceTimersByTime(2500)
    })
    expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/onboarding')
  })
})
