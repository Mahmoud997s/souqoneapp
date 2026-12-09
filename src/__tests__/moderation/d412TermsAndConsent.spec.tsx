import React from 'react'
import { Linking } from 'react-native'
import { render, fireEvent, waitFor, cleanup, act } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import RegisterScreen from '../../../app/(auth)/register'
import LoginScreen from '../../../app/(auth)/login'
import { TermsAcceptanceModal } from '../../components/moderation'
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../constants/legal'
import { authApi } from '../../api/auth'
import { termsApi } from '../../api/terms'
import { useAuthStore } from '../../store/authStore'
import { useTermsGateStore } from '../../store/termsGateStore'
import { toastService } from '../../store/toastStore'
import { logError } from '../../utils/safeLog'
import {
  CONTENT_BLOCKED_FIELD_MESSAGE_AR,
  TERMS_REQUIRED_MESSAGE_AR,
  TERMS_VERSION_MISMATCH_MESSAGE_AR,
} from '../../utils/termsAndContentErrors'
import { AUTH_COPY } from '../../constants/authMessages'
import { GoogleSignin, isSuccessResponse, isGoogleSignInAvailable } from '../../services/googleAuth'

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

jest.mock('../../api/terms', () => ({
  termsApi: {
    acceptTerms: jest.fn(),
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

jest.mock('../../services/appleAuth', () => ({
  isAppleAuthAvailable: jest.fn().mockResolvedValue(false),
  signInWithApple: jest.fn(),
  AppleAuthenticationButton: () => null,
  AppleAuthenticationButtonType: { CONTINUE: 0 },
  AppleAuthenticationButtonStyle: { BLACK: 0 },
}))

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

describe('D-412 Req 3, 4 & 7: Registration Consent, OAuth TERMS_REQUIRED & TermsAcceptanceModal', () => {
  const openURLSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined)
  const mockLogout = jest.fn().mockResolvedValue(undefined)
  const mockSetAuth = jest.fn().mockResolvedValue(undefined)
  const mockSetGuest = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    useTermsGateStore.getState().reset()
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

  describe('RegisterScreen terms consent (Req 3)', () => {
    it('starts unchecked by default, blocks submission with inline error, and sends acceptTerms: true once checked', async () => {
      ;(authApi.register as jest.Mock).mockResolvedValueOnce({
        data: {
          user: {
            id: 'u-new',
            username: 'salemalharthi',
            email: 'salem@example.com',
            role: 'USER',
            isVerified: true,
          },
          accessToken: 'acc',
          refreshToken: 'ref',
        },
      })

      const screen = await render(<RegisterScreen />)
      const checkbox = screen.getByTestId('register-terms-checkbox')
      const submitBtn = screen.getByTestId('register-submit-btn')
      expect(checkbox.props.accessibilityState).toEqual(
        expect.objectContaining({ checked: false })
      )
      expect(submitBtn.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )

      await fillValidRegisterForm(screen)
      await fireEvent.press(submitBtn)

      expect(authApi.register).not.toHaveBeenCalled()
      expect(screen.getByTestId('register-terms-error')).toBeTruthy()
      expect(screen.getByText(TERMS_REQUIRED_MESSAGE_AR)).toBeTruthy()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'warning',
        title: TERMS_REQUIRED_MESSAGE_AR,
      })
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Warning
      )

      await fireEvent.press(checkbox)
      expect(screen.queryByTestId('register-terms-error')).toBeNull()
      // Age checkbox is still unchecked so submit remains visually disabled (D-417)
      expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )

      await fireEvent.press(screen.getByTestId('register-age-checkbox'))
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

    it('does not crash if haptics fails when pressing submit before accepting terms', async () => {
      ;(Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error('haptics unavailable'))

      const screen = await render(<RegisterScreen />)
      await fillValidRegisterForm(screen)
      await fireEvent.press(screen.getByTestId('register-submit-btn'))

      expect(authApi.register).not.toHaveBeenCalled()
      expect(screen.getByTestId('register-terms-error')).toBeTruthy()
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'warning',
        title: TERMS_REQUIRED_MESSAGE_AR,
      })
    })

    it('opens real TERMS_OF_SERVICE_URL and PRIVACY_POLICY_URL from consent links', async () => {
      const screen = await render(<RegisterScreen />)

      await fireEvent.press(screen.getByTestId('register-terms-terms-link'))
      await fireEvent.press(screen.getByTestId('register-terms-privacy-link'))

      expect(openURLSpy).toHaveBeenCalledWith(TERMS_OF_SERVICE_URL)
      expect(openURLSpy).toHaveBeenCalledWith(PRIVACY_POLICY_URL)
    })

    it('surfaces inline CONTENT_BLOCKED errors on signup without logging blocked text', async () => {
      ;(authApi.register as jest.Mock).mockRejectedValueOnce({
        response: {
          status: 400,
          data: {
            message: 'النص فيه كلمات غير مسموح بيها',
            fieldErrors: [{ field: 'displayName', code: 'CONTENT_BLOCKED' }],
          },
        },
      })

      const screen = await render(<RegisterScreen />)
      await fillValidRegisterForm(screen)
      await fireEvent.press(screen.getByTestId('register-terms-checkbox'))
      await fireEvent.press(screen.getByTestId('register-age-checkbox'))
      await fireEvent.press(screen.getByText('إنشاء الحساب'))

      await waitFor(() => {
        expect(screen.getByText(CONTENT_BLOCKED_FIELD_MESSAGE_AR)).toBeTruthy()
      })
      expect(logError).not.toHaveBeenCalled()
    })
  })

  describe('LoginScreen existing login vs OAuth TERMS_REQUIRED (Req 3)', () => {
    it('does NOT render any terms consent checkbox on existing email/password login', async () => {
      const screen = await render(<LoginScreen />)
      expect(screen.queryByTestId('register-terms-checkbox')).toBeNull()
      expect(screen.queryByTestId('oauth-terms-checkbox')).toBeNull()
      expect(screen.queryByTestId('oauth-terms-modal')).toBeNull()
    })

    it('opens OAuth terms modal when Google login returns 400 TERMS_REQUIRED and retries with acceptTerms: true', async () => {
      ;(isGoogleSignInAvailable as jest.Mock).mockReturnValue(true)
      ;(isSuccessResponse as jest.Mock).mockReturnValue(true)
      ;(GoogleSignin?.signIn as jest.Mock).mockResolvedValueOnce({
        data: { idToken: 'google-id-token-xyz' },
      })
      ;(authApi.loginGoogle as jest.Mock)
        .mockRejectedValueOnce({
          response: {
            status: 400,
            data: { code: 'TERMS_REQUIRED', message: 'يجب الموافقة على الشروط والأحكام' },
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
              termsVersion: '2026-12-01',
              currentTermsVersion: '2026-12-01',
            },
            accessToken: 'acc-g',
            refreshToken: 'ref-g',
          },
        })

      const screen = await render(<LoginScreen />)
      await fireEvent.press(screen.getByText(AUTH_COPY.login.googleButton))

      await waitFor(() => {
        expect(screen.getByTestId('oauth-terms-modal')).toBeTruthy()
      })

      expect(authApi.loginGoogle).toHaveBeenCalledTimes(1)
      expect(authApi.loginGoogle).toHaveBeenCalledWith('google-id-token-xyz')

      // Attempting to continue without checking shows dimmed state, warning toast, warning haptic, inline error, and blocks call
      const confirmBtn = screen.getByTestId('oauth-terms-confirm-btn')
      expect(confirmBtn.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )
      await fireEvent.press(confirmBtn)
      expect(screen.getByTestId('oauth-terms-error')).toBeTruthy()
      expect(authApi.loginGoogle).toHaveBeenCalledTimes(1)
      expect(toastService.show).toHaveBeenCalledWith({
        kind: 'warning',
        title: TERMS_REQUIRED_MESSAGE_AR,
      })
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Warning
      )

      // Check both terms and age, then confirm
      await fireEvent.press(screen.getByTestId('oauth-terms-checkbox'))
      expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true })
      )
      await fireEvent.press(screen.getByTestId('oauth-age-checkbox'))
      expect(screen.getByTestId('oauth-terms-confirm-btn').props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: false })
      )
      await fireEvent.press(screen.getByTestId('oauth-terms-confirm-btn'))

      await waitFor(() => {
        expect(authApi.loginGoogle).toHaveBeenCalledTimes(2)
      })
      expect(authApi.loginGoogle).toHaveBeenNthCalledWith(2, 'google-id-token-xyz', true, true)
      expect(mockSetAuth).toHaveBeenCalledTimes(1)
    })

    it('D-517 Item 1: pressing cancel-home on OAuth consent enters guest mode and routes to Home', async () => {
      ;(isGoogleSignInAvailable as jest.Mock).mockReturnValue(true)
      ;(isSuccessResponse as jest.Mock).mockReturnValue(true)
      ;(GoogleSignin?.signIn as jest.Mock).mockResolvedValueOnce({
        data: { idToken: 'google-id-token-xyz' },
      })
      ;(authApi.loginGoogle as jest.Mock).mockRejectedValueOnce({
        response: {
          status: 400,
          data: { code: 'TERMS_REQUIRED', message: 'يجب الموافقة على الشروط والأحكام' },
        },
      })

      const screen = await render(<LoginScreen />)
      await fireEvent.press(screen.getByText(AUTH_COPY.login.googleButton))

      await waitFor(() => {
        expect(screen.getByTestId('oauth-terms-modal')).toBeTruthy()
      })

      await fireEvent.press(screen.getByTestId('oauth-terms-cancel'))
      expect(mockSetGuest).toHaveBeenCalledWith(true)
      expect(mockRouterReplace).toHaveBeenCalledWith('/(tabs)')
    })
  })

  describe('TermsAcceptanceModal (Req 4 & 7)', () => {
    it('accepts server-supplied currentTermsVersion, updates authStore user, and closes modal', async () => {
      useAuthStore.setState({
        user: {
          id: 'u-old',
          username: 'olduser',
          email: 'old@example.com',
          role: 'USER',
          isVerified: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          termsAcceptedAt: null,
          termsVersion: null,
          currentTermsVersion: '2026-12-01',
        },
        isLoggedIn: true,
      })
      useTermsGateStore.getState().openFromStartup('2026-12-01')

      ;(termsApi.acceptTerms as jest.Mock).mockResolvedValueOnce({
        data: {
          termsAcceptedAt: '2026-12-02T17:00:00.000Z',
          termsVersion: '2026-12-01',
          currentTermsVersion: '2026-12-01',
        },
      })

      const screen = await render(<TermsAcceptanceModal />)
      expect(screen.getByTestId('terms-acceptance-modal')).toBeTruthy()

      await fireEvent.press(screen.getByTestId('terms-modal-terms-link'))
      await fireEvent.press(screen.getByTestId('terms-modal-privacy-link'))
      expect(openURLSpy).toHaveBeenCalledWith(TERMS_OF_SERVICE_URL)
      expect(openURLSpy).toHaveBeenCalledWith(PRIVACY_POLICY_URL)

      await fireEvent.press(screen.getByTestId('terms-accept-btn'))

      await waitFor(() => {
        expect(termsApi.acceptTerms).toHaveBeenCalledWith('2026-12-01')
        expect(useTermsGateStore.getState().visible).toBe(false)
      })
      expect(useAuthStore.getState().user?.termsVersion).toBe('2026-12-01')
      expect(useAuthStore.getState().user?.termsAcceptedAt).toBe('2026-12-02T17:00:00.000Z')
    })

    it('handles TERMS_VERSION_MISMATCH by calling authApi.me() to refresh currentTermsVersion', async () => {
      useAuthStore.setState({
        user: {
          id: 'u-old',
          username: 'olduser',
          email: 'old@example.com',
          role: 'USER',
          isVerified: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          termsAcceptedAt: null,
          termsVersion: '2026-01-01',
          currentTermsVersion: '2026-11-01',
        },
        isLoggedIn: true,
      })
      useTermsGateStore.getState().openFromActionError()

      ;(termsApi.acceptTerms as jest.Mock).mockRejectedValueOnce({
        response: {
          status: 400,
          data: { code: 'TERMS_VERSION_MISMATCH', message: 'النسخة تغيرت' },
        },
      })
      ;(authApi.me as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 'u-old',
          username: 'olduser',
          email: 'old@example.com',
          role: 'USER',
          isVerified: true,
          termsAcceptedAt: null,
          termsVersion: '2026-01-01',
          currentTermsVersion: '2026-12-15',
        },
      })

      const screen = await render(<TermsAcceptanceModal />)
      await fireEvent.press(screen.getByTestId('terms-accept-btn'))

      await waitFor(() => {
        expect(authApi.me).toHaveBeenCalledTimes(1)
        expect(screen.getByTestId('terms-modal-error')).toBeTruthy()
      })
      expect(screen.getByText(TERMS_VERSION_MISMATCH_MESSAGE_AR)).toBeTruthy()
      expect(useAuthStore.getState().user?.currentTermsVersion).toBe('2026-12-15')
      expect(useTermsGateStore.getState().visible).toBe(true)
    })

    it('allows dismissing for browse-only without blocking browsing, and supports logout', async () => {
      useAuthStore.setState({
        user: {
          id: 'u-old',
          username: 'olduser',
          email: 'old@example.com',
          role: 'USER',
          isVerified: true,
          createdAt: '2026-01-01T00:00:00.000Z',
          termsVersion: null,
          currentTermsVersion: '2026-12-01',
        },
        isLoggedIn: true,
      })
      useTermsGateStore.getState().openFromStartup('2026-12-01')

      const screen = await render(<TermsAcceptanceModal />)
      await fireEvent.press(screen.getByTestId('terms-browse-btn'))

      expect(useTermsGateStore.getState().visible).toBe(false)
      expect(useTermsGateStore.getState().dismissedVersion).toBe('2026-12-01')

      // Re-calling openFromStartup for the same dismissed version does NOT re-open during browsing
      useTermsGateStore.getState().openFromStartup('2026-12-01')
      expect(useTermsGateStore.getState().visible).toBe(false)

      // Action-blocked error STILL re-opens the modal
      await act(async () => {
        useTermsGateStore.getState().openFromActionError()
      })
      expect(useTermsGateStore.getState().visible).toBe(true)

      await fireEvent.press(screen.getByTestId('terms-logout-btn'))
      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1)
      })
    })
  })
})
