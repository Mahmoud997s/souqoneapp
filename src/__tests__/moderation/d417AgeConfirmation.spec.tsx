import React from 'react'
import { Platform } from 'react-native'
import { render, fireEvent, waitFor, cleanup } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import RegisterScreen from '../../../app/(auth)/register'
import LoginScreen from '../../../app/(auth)/login'
import { authApi } from '../../api/auth'
import { useAuthStore } from '../../store/authStore'
import { toastService } from '../../store/toastStore'
import { AUTH_COPY } from '../../constants/authMessages'
import {
  AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  isAgeConfirmationRequiredError,
  isOAuthConsentRequiredError,
} from '../../utils/termsAndContentErrors'
import { GoogleSignin, isSuccessResponse, isGoogleSignInAvailable } from '../../services/googleAuth'
import { isAppleAuthAvailable, signInWithApple } from '../../services/appleAuth'
import type { AppleLoginPayload } from '../../types/auth.types'

const mockRouterReplace = jest.fn()
const mockRouterPush = jest.fn()
const mockRouterBack = jest.fn()

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}))

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
  },
  useLocalSearchParams: () => ({}),
}))

jest.mock('expo-blur', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    BlurView: ({ children, ...props }: { children?: React.ReactNode }) =>
      ReactMock.createElement(RNView, props, children),
  }
})

jest.mock('expo-image', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  return {
    Image: (props: Record<string, unknown>) => ReactMock.createElement(RNView, props),
  }
})

jest.mock('../../components/ui/GovernorateWilayaSelect', () => ({
  GovernorateWilayaSelect: () => null,
}))

jest.mock('../../api/auth', () => ({
  authApi: {
    register: jest.fn(),
    login: jest.fn(),
    loginGoogle: jest.fn(),
    loginApple: jest.fn(),
    me: jest.fn(),
    logout: jest.fn(),
  },
}))

jest.mock('../../utils/safeLog', () => ({
  logError: jest.fn(),
  logWarn: jest.fn(),
}))

jest.mock('../../services/googleAuth', () => ({
  configureGoogleSignIn: jest.fn(),
  isGoogleSignInAvailable: jest.fn(() => true),
  isSuccessResponse: jest.fn(() => true),
  isErrorWithCode: jest.fn(() => false),
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
  GoogleSignin: {
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
  },
}))

jest.mock('../../services/appleAuth', () => {
  const ReactMock = require('react')
  const { TouchableOpacity: RNTouchableOpacity, Text: RNText } = require('react-native')
  return {
    isAppleAuthAvailable: jest.fn().mockResolvedValue(true),
    signInWithApple: jest.fn(),
    AppleAuthenticationButton: ({ onPress }: { onPress?: () => void }) =>
      ReactMock.createElement(
        RNTouchableOpacity,
        { testID: 'apple-signin-btn', onPress },
        ReactMock.createElement(RNText, null, 'Apple Sign In')
      ),
    AppleAuthenticationButtonType: { CONTINUE: 0 },
    AppleAuthenticationButtonStyle: { BLACK: 0 },
  }
})

jest.mock('../../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
    dismissByDedupeKey: jest.fn(),
  },
}))

jest.mock('../../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
  },
}))

describe('D-417: 18+ Age Confirmation on Register, Google OAuth, and Apple OAuth', () => {
  const originalPlatformOS = Platform.OS
  const mockSetAuth = jest.fn().mockResolvedValue(undefined)
  const mockSetGuest = jest.fn()
  const mockLogout = jest.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    jest.clearAllMocks()
    Platform.OS = 'ios'
    ;(isGoogleSignInAvailable as jest.Mock).mockReturnValue(true)
    ;(isSuccessResponse as jest.Mock).mockReturnValue(true)
    ;(isAppleAuthAvailable as jest.Mock).mockResolvedValue(true)
    useAuthStore.setState({
      user: null,
      isLoggedIn: false,
      isGuest: false,
      isLoading: false,
      setAuth: mockSetAuth,
      setGuest: mockSetGuest,
      logout: mockLogout,
    })
  })

  afterEach(async () => {
    Platform.OS = originalPlatformOS
    await cleanup()
  })

  async function fillValidRegisterForm(screen: Awaited<ReturnType<typeof render>>) {
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.displayNamePlaceholder),
      'سالم الحارثي'
    )
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.usernamePlaceholder),
      'salemalharthi'
    )
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.emailPlaceholder),
      'salem@example.com'
    )
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.phonePlaceholder),
      '91234567'
    )
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.passwordPlaceholder),
      'StrongPass1'
    )
    await fireEvent.changeText(
      screen.getByPlaceholderText(AUTH_COPY.register.confirmPasswordPlaceholder),
      'StrongPass1'
    )
  }

  describe('Error helpers in termsAndContentErrors.ts', () => {
    it('matches 400 AGE_CONFIRMATION_REQUIRED and rejects wrong status/code shapes', () => {
      expect(
        isAgeConfirmationRequiredError({
          response: { status: 400, data: { code: 'AGE_CONFIRMATION_REQUIRED' } },
        })
      ).toBe(true)
      expect(
        isAgeConfirmationRequiredError({
          statusCode: 400,
          code: 'AGE_CONFIRMATION_REQUIRED',
        })
      ).toBe(true)
      expect(
        isAgeConfirmationRequiredError({
          response: { status: 400, data: { code: 'TERMS_REQUIRED' } },
        })
      ).toBe(false)
      expect(
        isAgeConfirmationRequiredError({
          response: { status: 403, data: { code: 'AGE_CONFIRMATION_REQUIRED' } },
        })
      ).toBe(false)
      expect(isAgeConfirmationRequiredError(null)).toBe(false)
    })

    it('isOAuthConsentRequiredError matches EITHER TERMS_REQUIRED or AGE_CONFIRMATION_REQUIRED', () => {
      expect(
        isOAuthConsentRequiredError({
          response: { status: 400, data: { code: 'TERMS_REQUIRED' } },
        })
      ).toBe(true)
      expect(
        isOAuthConsentRequiredError({
          response: { status: 400, data: { code: 'AGE_CONFIRMATION_REQUIRED' } },
        })
      ).toBe(true)
      expect(
        isOAuthConsentRequiredError({
          response: { status: 400, data: { code: 'CONTENT_BLOCKED' } },
        })
      ).toBe(false)
    })
  })

  describe('RegisterScreen dual checkbox gating & payload', () => {
    it('blocks submit when ONLY terms is checked, shows age inline error + warning toast + haptic, and sends both once both checked', async () => {
      ;(authApi.register as jest.Mock).mockResolvedValueOnce({
        data: {
          user: {
            id: 'u-18',
            username: 'salemalharthi',
            email: 'salem@example.com',
            role: 'USER',
            isVerified: true,
            createdAt: '2026-12-03T00:00:00.000Z',
          },
          accessToken: 'acc',
          refreshToken: 'ref',
        },
      })

      const screen = await render(<RegisterScreen />)
      expect(screen.getByText(AUTH_COPY.register.ageCheckboxLabel)).toBeTruthy()
      const ageBox = screen.getByTestId('register-age-checkbox')
      expect(ageBox.props.accessibilityState).toEqual(
        expect.objectContaining({ checked: false })
      )

      await fillValidRegisterForm(screen)

      // Check ONLY terms checkbox — age remains unchecked
      await fireEvent.press(screen.getByTestId('register-terms-checkbox'))
      expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )

      await fireEvent.press(screen.getByTestId('register-submit-btn'))

      expect(authApi.register).not.toHaveBeenCalled()
      expect(screen.getByTestId('register-age-error')).toBeTruthy()
      expect(screen.getByText(AGE_CONFIRMATION_REQUIRED_MESSAGE_AR)).toBeTruthy()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'warning',
        title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
      })
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Warning
      )

      // Now check age checkbox too -> error clears, button enables, request includes BOTH flags
      await fireEvent.press(ageBox)
      expect(screen.queryByTestId('register-age-error')).toBeNull()
      expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: false })
      )

      await fireEvent.press(screen.getByTestId('register-submit-btn'))

      await waitFor(() => {
        expect(authApi.register).toHaveBeenCalledTimes(1)
      })
      expect(authApi.register).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'salemalharthi',
          acceptTerms: true,
          ageConfirmed: true,
        })
      )
    })

    it('blocks submit when ONLY age is checked, shows terms inline error + warning toast + haptic', async () => {
      const screen = await render(<RegisterScreen />)
      await fillValidRegisterForm(screen)

      await fireEvent.press(screen.getByTestId('register-age-checkbox'))
      expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )

      await fireEvent.press(screen.getByTestId('register-submit-btn'))

      expect(authApi.register).not.toHaveBeenCalled()
      expect(screen.getByTestId('register-terms-error')).toBeTruthy()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'warning',
        title: TERMS_REQUIRED_MESSAGE_AR,
      })
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Warning
      )
    })

    it('maps backend 400 AGE_CONFIRMATION_REQUIRED to inline age error without crashing if haptics fails', async () => {
      ;(Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error('no haptics'))
      ;(authApi.register as jest.Mock).mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            code: 'AGE_CONFIRMATION_REQUIRED',
            message: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
          },
        },
      })

      const screen = await render(<RegisterScreen />)
      await fillValidRegisterForm(screen)

      // Trigger age haptic failure path first
      await fireEvent.press(screen.getByTestId('register-terms-checkbox'))
      await fireEvent.press(screen.getByTestId('register-submit-btn'))
      expect(authApi.register).not.toHaveBeenCalled()

      // Then check age and hit server 400 AGE_CONFIRMATION_REQUIRED
      await fireEvent.press(screen.getByTestId('register-age-checkbox'))
      await fireEvent.press(screen.getByTestId('register-submit-btn'))

      await waitFor(() => {
        expect(screen.getByTestId('register-age-error')).toBeTruthy()
      })
    })
  })

  describe('LoginScreen Google OAuth consent modal (TERMS_REQUIRED & AGE_CONFIRMATION_REQUIRED)', () => {
    it.each(['TERMS_REQUIRED', 'AGE_CONFIRMATION_REQUIRED'] as const)(
      'opens oauth-terms-modal on Google 400 %s, blocks with one box, and retries with both acceptTerms & ageConfirmed',
      async (errorCode) => {
        ;(GoogleSignin?.signIn as jest.Mock).mockResolvedValueOnce({
          data: { idToken: `google-token-${errorCode}` },
        })
        ;(authApi.loginGoogle as jest.Mock)
          .mockRejectedValueOnce({
            response: {
              status: 400,
              data: { code: errorCode, message: 'required' },
            },
          })
          .mockResolvedValueOnce({
            data: {
              user: {
                id: 'u-google',
                username: 'guser',
                email: 'g@example.com',
                role: 'USER',
                isVerified: true,
                createdAt: '2026-12-03T00:00:00.000Z',
              },
              accessToken: 'acc-g',
              refreshToken: 'ref-g',
            },
          })

        const screen = await render(<LoginScreen />)
        expect(screen.queryByTestId('oauth-age-checkbox')).toBeNull()

        await fireEvent.press(screen.getByText(AUTH_COPY.login.googleButton))

        await waitFor(() => {
          expect(screen.getByTestId('oauth-terms-modal')).toBeTruthy()
        })

        // First attempt MUST NOT send acceptTerms or ageConfirmed
        expect(authApi.loginGoogle).toHaveBeenCalledTimes(1)
        expect(authApi.loginGoogle).toHaveBeenCalledWith(`google-token-${errorCode}`)

        expect(screen.getByText(AUTH_COPY.register.ageCheckboxLabel)).toBeTruthy()

        // Only terms checked -> confirm button stays disabled and blocks API call with age toast+haptic
        await fireEvent.press(screen.getByTestId('oauth-terms-checkbox'))
        expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
          expect.objectContaining({ disabled: true })
        )
        await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))
        expect(authApi.loginGoogle).toHaveBeenCalledTimes(1)
        expect(screen.getByTestId('oauth-age-error')).toBeTruthy()
        expect(toastService.show).toHaveBeenCalledWith({
          kind: 'warning',
          title: AGE_CONFIRMATION_REQUIRED_MESSAGE_AR,
        })
        expect(Haptics.notificationAsync).toHaveBeenCalledWith(
          Haptics.NotificationFeedbackType.Warning
        )

        // Toggle terms off and age on -> only age checked -> still disabled and blocks API call with terms toast+haptic
        jest.clearAllMocks()
        await fireEvent.press(screen.getByTestId('oauth-terms-checkbox'))
        await fireEvent.press(screen.getByTestId('oauth-age-checkbox'))
        expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
          expect.objectContaining({ disabled: true })
        )
        await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))
        expect(authApi.loginGoogle).not.toHaveBeenCalled()
        expect(screen.getByTestId('oauth-terms-error')).toBeTruthy()
        expect(toastService.show).toHaveBeenCalledWith({
          kind: 'warning',
          title: TERMS_REQUIRED_MESSAGE_AR,
        })

        // Check terms too -> both checked -> button enabled -> retry sends acceptTerms:true AND ageConfirmed:true
        await fireEvent.press(screen.getByTestId('oauth-terms-checkbox'))
        expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
          expect.objectContaining({ disabled: false })
        )
        await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))

        await waitFor(() => {
          expect(authApi.loginGoogle).toHaveBeenCalledTimes(1)
        })
        expect(authApi.loginGoogle).toHaveBeenCalledWith(`google-token-${errorCode}`, true, true)
        expect(mockSetAuth).toHaveBeenCalledTimes(1)
      }
    )
  })

  describe('LoginScreen Apple OAuth consent modal (TERMS_REQUIRED & AGE_CONFIRMATION_REQUIRED)', () => {
    it.each(['TERMS_REQUIRED', 'AGE_CONFIRMATION_REQUIRED'] as const)(
      'opens oauth-terms-modal on Apple 400 %s, blocks with one box, and retries with same credential/nonce plus both flags',
      async (errorCode) => {
        const applePayload: AppleLoginPayload = {
          identityToken: `apple-token-${errorCode}`,
          nonce: `apple-nonce-${errorCode}`,
          fullName: { givenName: 'سالم', familyName: 'الحارثي' },
          authorizationCode: `apple-code-${errorCode}`,
        }

        ;(signInWithApple as jest.Mock).mockResolvedValueOnce(applePayload)
        ;(authApi.loginApple as jest.Mock)
          .mockRejectedValueOnce({
            response: {
              status: 400,
              data: { code: errorCode, message: 'required' },
            },
          })
          .mockResolvedValueOnce({
            data: {
              user: {
                id: 'u-apple',
                username: 'auser',
                email: 'a@example.com',
                role: 'USER',
                isVerified: true,
                createdAt: '2026-12-03T00:00:00.000Z',
              },
              accessToken: 'acc-a',
              refreshToken: 'ref-a',
            },
          })

        const screen = await render(<LoginScreen />)

        await waitFor(() => {
          expect(screen.getByTestId('apple-signin-btn')).toBeTruthy()
        })

        await fireEvent.press(screen.getByTestId('apple-signin-btn'))

        await waitFor(() => {
          expect(screen.getByTestId('oauth-terms-modal')).toBeTruthy()
        })

        // First attempt MUST NOT send acceptTerms or ageConfirmed
        expect(authApi.loginApple).toHaveBeenCalledTimes(1)
        expect(authApi.loginApple).toHaveBeenCalledWith(applePayload)
        const firstArg = (authApi.loginApple as jest.Mock).mock.calls[0][0] as Record<string, unknown>
        expect('acceptTerms' in firstArg).toBe(false)
        expect('ageConfirmed' in firstArg).toBe(false)

        // Only terms checked -> blocked
        await fireEvent.press(screen.getByTestId('oauth-terms-checkbox'))
        expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
          expect.objectContaining({ disabled: true })
        )
        await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))
        expect(authApi.loginApple).toHaveBeenCalledTimes(1)
        expect(screen.getByTestId('oauth-age-error')).toBeTruthy()

        // Check age too -> both checked -> retry preserves exact Apple payload + adds both flags
        await fireEvent.press(screen.getByTestId('oauth-age-checkbox'))
        expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
          expect.objectContaining({ disabled: false })
        )
        await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))

        await waitFor(() => {
          expect(authApi.loginApple).toHaveBeenCalledTimes(2)
        })
        expect(authApi.loginApple).toHaveBeenNthCalledWith(2, {
          ...applePayload,
          acceptTerms: true,
          ageConfirmed: true,
        })
        expect(mockSetAuth).toHaveBeenCalledTimes(1)
      }
    )
  })
})
