import { StyleSheet, Text } from 'react-native'
import { act, cleanup, fireEvent, render } from '@testing-library/react-native'
import { AuthScreenShell } from '../features/auth/components/AuthScreenShell'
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

describe('D-420 Auth Polish (Item 3)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    useAuthStore.setState({ isLoggedIn: false })
  })

  afterEach(async () => {
    await cleanup()
    jest.useRealTimers()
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
