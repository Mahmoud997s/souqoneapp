import { StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { cleanup, render } from '@testing-library/react-native'
import LoginScreen from '../../app/(auth)/login'
import { AUTH_COPY } from '../constants/authMessages'

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}))

jest.mock('expo-router', () => ({
  router: {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => ({}),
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

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
}))

jest.mock('../services/googleAuth', () => ({
  GoogleSignin: {
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
  },
  configureGoogleSignIn: jest.fn(),
  isGoogleSignInAvailable: () => true,
  isSuccessResponse: () => false,
  isErrorWithCode: () => false,
  statusCodes: { SIGN_IN_CANCELLED: '1', IN_PROGRESS: '2', PLAY_SERVICES_NOT_AVAILABLE: '3' },
}))

jest.mock('../services/appleAuth', () => ({
  AppleAuthenticationButton: 'AppleAuthenticationButton',
  AppleAuthenticationButtonStyle: { BLACK: 2 },
  AppleAuthenticationButtonType: { CONTINUE: 1 },
  isAppleAuthAvailable: jest.fn().mockResolvedValue(true),
  signInWithApple: jest.fn(),
}))

function flattenView(style: StyleProp<ViewStyle>): ViewStyle {
  return (StyleSheet.flatten(style) ?? {}) as ViewStyle
}

function flattenText(style: StyleProp<TextStyle>): TextStyle {
  return (StyleSheet.flatten(style) ?? {}) as TextStyle
}

describe('D-424 Google button label — Continue with Google (LTR)', () => {
  afterEach(async () => {
    await cleanup()
  })

  it('renders login-google-btn with visible text and accessibilityLabel "Continue with Google" in an LTR centered row', async () => {
    expect(AUTH_COPY.login.googleButton).toBe('Continue with Google')

    const screen = await render(<LoginScreen />)

    const googleBtn = screen.getByTestId('login-google-btn')
    expect(googleBtn.props.accessibilityLabel).toBe('Continue with Google')

    const btnStyle = flattenView(googleBtn.props.style)
    expect(btnStyle.flexDirection).toBe('row')
    expect(btnStyle.direction).toBe('ltr')
    expect(btnStyle.justifyContent).toBe('center')

    const labelNode = screen.getByText('Continue with Google')
    expect(labelNode.props.numberOfLines).toBe(1)
    const labelStyle = flattenText(labelNode.props.style)
    expect(labelStyle.writingDirection).toBe('ltr')
    expect(labelStyle.textAlign).toBe('center')
  })
})
