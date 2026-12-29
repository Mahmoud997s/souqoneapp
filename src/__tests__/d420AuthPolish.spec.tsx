import { StyleSheet, Text } from 'react-native'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { AuthScreenShell } from '../features/auth/components/AuthScreenShell'
import {
  GLASS_BUTTON_BAR_BORDER_COLOR,
  GLASS_BUTTON_BAR_BORDER_WIDTH,
  GlassButtonBar,
} from '../components/auth/GlassButtonBar'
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

describe('D-420 Auth Polish (Items 2, 3)', () => {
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

  it('(Item 3) AuthScreenShell names the page beside the way back, above the scroll', async () => {
    const onBack = jest.fn()
    const screen = await render(
      <AuthScreenShell testID="polish-shell" topBarTitle="استعادة الحساب" onBackPress={onBack}>
        <Text testID="polish-body">محتوى</Text>
      </AuthScreenShell>
    )

    expect(screen.getByTestId('polish-shell-top-bar')).toBeTruthy()
    expect(screen.getByText('استعادة الحساب')).toBeTruthy()

    const backBtn = screen.getByTestId('polish-shell-top-bar-back')
    expect(backBtn.props.accessibilityLabel).toBe('رجوع')
    await fireEvent.press(backBtn)
    expect(onBack).toHaveBeenCalledTimes(1)

    const scroll = screen.getByTestId('polish-shell-scroll')
    const scrollStyle = StyleSheet.flatten(scroll.props.contentContainerStyle)
    expect(scrollStyle.paddingTop).toBe(Spacing.space2)
  })
})
