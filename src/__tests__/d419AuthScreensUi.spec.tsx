import fs from 'fs'
import path from 'path'
import { Platform, type StyleProp, StyleSheet, Text, type TextStyle } from 'react-native'
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react-native'
import LoginScreen from '../../app/(auth)/login'
import RegisterScreen from '../../app/(auth)/register'
import ForgotPasswordScreen from '../../app/(auth)/forgot-password'
import ResetPasswordScreen from '../../app/(auth)/reset-password'
import VerifyEmailScreen from '../../app/(auth)/verify-email'
import { AuthScreenShell } from '../features/auth/components/AuthScreenShell'
import {
  AUTH_LAYOUT_THRESHOLDS,
  computeAuthLayoutMetrics,
  selectAuthSizeClass,
} from '../features/auth/model/authLayoutMetrics'
import { AUTH_COPY, AUTH_VALIDATION_MESSAGES } from '../constants/authMessages'
import { useAuthStore } from '../store/authStore'
import { usePendingVerificationStore } from '../store/pendingVerificationStore'

const mockRouterReplace = jest.fn()
const mockRouterPush = jest.fn()
const mockRouterBack = jest.fn()

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  impactAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  ImpactFeedbackStyle: { Light: 'light' },
}))

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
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

jest.mock('../api/locations', () => ({
  locationsApi: {
    getGovernorates: jest.fn().mockResolvedValue([{ id: 1, nameAr: 'مسقط', nameEn: 'Muscat' }]),
    getWilayas: jest.fn().mockResolvedValue([{ id: 10, nameAr: 'السيب', nameEn: 'Seeb' }]),
  },
}))

jest.mock('../api/auth', () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
    loginGoogle: jest.fn(),
    loginApple: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    verifyEmail: jest.fn(),
    resendVerification: jest.fn(),
  },
}))

jest.mock('../services/googleAuth', () => ({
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

jest.mock('../services/appleAuth', () => {
  const ReactMock = require('react')
  const { TouchableOpacity: RNTouchableOpacity, Text: RNText } = require('react-native')
  return {
    isAppleAuthAvailable: jest.fn().mockResolvedValue(true),
    signInWithApple: jest.fn(),
    AppleAuthenticationButton: ({ onPress }: { onPress?: () => void }) =>
      ReactMock.createElement(
        RNTouchableOpacity,
        { testID: 'apple-signin-btn', onPress },
        ReactMock.createElement(RNText, null, 'Apple')
      ),
    AppleAuthenticationButtonType: { CONTINUE: 0 },
    AppleAuthenticationButtonStyle: { BLACK: 0 },
  }
})

jest.mock('../store/toastStore', () => ({
  toastService: {
    show: jest.fn(),
    confirm: jest.fn(),
    dismissByDedupeKey: jest.fn(),
  },
}))

jest.mock('../store/dialogStore', () => ({
  dialogService: {
    alert: jest.fn(),
  },
}))

function collectTextFontSizes(node: unknown, out: number[] = []): number[] {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const child of node) collectTextFontSizes(child, out)
    return out
  }
  const el = node as {
    type?: unknown
    props?: { style?: StyleProp<TextStyle> }
    children?: unknown[]
  }
  if (el.type === 'Text' && el.props?.style) {
    const flat = StyleSheet.flatten(el.props.style)
    if (flat && typeof flat.fontSize === 'number') {
      out.push(flat.fontSize)
    }
  }
  if (Array.isArray(el.children)) {
    for (const child of el.children) collectTextFontSizes(child, out)
  }
  return out
}

function assertNoFontBelowFloor(tree: Awaited<ReturnType<typeof render>>, floor = 12) {
  const sizes = collectTextFontSizes(tree.toJSON())
  expect(sizes.length).toBeGreaterThan(0)
  for (const size of sizes) {
    expect(size).toBeGreaterThanOrEqual(floor)
  }
}

describe('D-419 Auth Screens UI Redesign, Shell, Keyboard Avoidance & Responsiveness', () => {
  const originalPlatform = Platform.OS
  const mockSetGuest = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    Platform.OS = 'ios'
    useAuthStore.setState({
      user: null,
      isLoggedIn: false,
      isGuest: false,
      isLoading: false,
      setGuest: mockSetGuest,
    })
    usePendingVerificationStore.setState({
      pending: {
        email: 'salem@example.com',
        token: 'verify-tok',
      },
    })
  })

  afterEach(async () => {
    Platform.OS = originalPlatform
    await cleanup()
  })

  it('(a, b, c, d, h, i) Register screen: no stepper, submit inside WizardStickyFooter, back="رجوع", dual consent gating, gov+wilaya selects, approved copy, font floor >= 12', async () => {
    const screen = await render(<RegisterScreen />)

    // (a) Old stepper removed
    expect(screen.queryByText('البيانات الأساسية للحساب')).toBeNull()

    // (b) Submit inside WizardStickyFooter
    const stickyFooter = screen.getByTestId('wizard-sticky-footer')
    expect(within(stickyFooter).getByTestId('register-submit-btn')).toBeTruthy()

    // (c) Back button accessibilityLabel = "رجوع"
    expect(screen.getByLabelText(AUTH_COPY.common.backLabel)).toBeTruthy()

    // (d) Submit disabled until both checkboxes checked
    expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true })
    )
    await fireEvent.press(screen.getByTestId('register-age-checkbox'))
    expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: true })
    )
    await fireEvent.press(screen.getByTestId('register-terms-checkbox'))
    expect(screen.getByTestId('register-submit-btn').props.accessibilityState).toEqual(
      expect.objectContaining({ disabled: false })
    )

    // (h) Governorate & Wilayat selects both exist
    expect(screen.getByTestId('gov-picker-btn')).toBeTruthy()
    expect(screen.getByTestId('wilaya-picker-btn')).toBeTruthy()

    // (i) Approved copy strings present
    expect(screen.getByText(AUTH_COPY.register.topBarTitle)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.register.displayNameLabel)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.register.usernameLabel)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.register.ageCheckboxLabel)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.register.submitButton)).toBeTruthy()

    assertNoFontBelowFloor(screen)
  })

  it('(e, f, i) Login screen: logo and heading, every way in, the native Apple button on iOS, guest works, font floor >= 12', async () => {
    const screen = await render(<LoginScreen />)

    await waitFor(() => {
      expect(screen.getByTestId('apple-signin-btn')).toBeTruthy()
    })

    expect(screen.getByTestId('brand-emblem')).toBeTruthy()
    expect(screen.getAllByText(AUTH_COPY.login.title).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(AUTH_COPY.login.subtitle)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.login.forgotLink)).toBeTruthy()
    expect(screen.getByText(AUTH_COPY.login.divider)).toBeTruthy()
    expect(screen.getByTestId('login-submit-btn')).toBeTruthy()
    expect(screen.getByTestId('login-google-btn')).toBeTruthy()
    expect(screen.getByTestId('login-register-link')).toBeTruthy()

    // (f) Guest button handler
    await fireEvent.press(screen.getByTestId('login-guest-btn'))
    expect(mockSetGuest).toHaveBeenCalledWith(true)
    expect(mockRouterReplace).toHaveBeenCalledWith('/(tabs)')

    assertNoFontBelowFloor(screen)
  })

  it('(c, e, i) Forgot, Reset, and Verify screens: GlassNavBar back="رجوع", buttons inside GlassButtonBar, approved copy, and verify-email KeyboardAvoidingView (A8)', async () => {
    // Forgot Password
    const forgot = await render(<ForgotPasswordScreen />)
    expect(forgot.getByLabelText(AUTH_COPY.common.backLabel)).toBeTruthy()
    expect(forgot.getByText(AUTH_COPY.forgot.topBarTitle)).toBeTruthy()
    expect(forgot.getByText(AUTH_COPY.forgot.title)).toBeTruthy()
    expect(forgot.getByText(AUTH_COPY.forgot.subtitle)).toBeTruthy()
    expect(within(forgot.getByTestId('forgot-submit-bar')).getByTestId('forgot-submit-btn')).toBeTruthy()
    assertNoFontBelowFloor(forgot)
    await cleanup()

    // Reset Password
    const reset = await render(<ResetPasswordScreen />)
    expect(reset.getByLabelText(AUTH_COPY.common.backLabel)).toBeTruthy()
    expect(reset.getByText(AUTH_COPY.reset.topBarTitle)).toBeTruthy()
    expect(reset.getByText(AUTH_COPY.reset.title)).toBeTruthy()
    expect(reset.getByText(AUTH_COPY.reset.subtitle)).toBeTruthy()
    expect(within(reset.getByTestId('reset-submit-bar')).getByTestId('reset-submit-btn')).toBeTruthy()
    assertNoFontBelowFloor(reset)
    await cleanup()

    // Verify Email (includes KeyboardAvoidingView fix from Addendum A)
    const verify = await render(<VerifyEmailScreen />)
    expect(verify.getByLabelText(AUTH_COPY.common.backLabel)).toBeTruthy()
    expect(verify.getByTestId('verify-screen-shell-kav')).toBeTruthy()
    expect(verify.getByText(AUTH_COPY.verify.topBarTitle)).toBeTruthy()
    expect(verify.getByText(AUTH_COPY.verify.title)).toBeTruthy()
    expect(verify.getByText(AUTH_COPY.verify.subtitle)).toBeTruthy()
    expect(within(verify.getByTestId('verify-submit-bar')).getByTestId('verify-submit-btn')).toBeTruthy()
    expect(verify.getByTestId('verify-resend-timer')).toBeTruthy()
    // Addendum F7: OTP boxes 46x56, radius 10, 24pt bold digit
    const otpBoxStyle = StyleSheet.flatten(verify.getByTestId('verify-otp-box-0').props.style)
    expect(otpBoxStyle.maxWidth).toBe(46)
    expect(otpBoxStyle.height).toBe(56)
    expect(otpBoxStyle.borderRadius).toBe(10)
    expect(otpBoxStyle.fontSize).toBe(24)
    assertNoFontBelowFloor(verify)
  })

  it('(A8) AuthScreenShell renders top bar, content, and pinned footer cleanly', async () => {
    const onBack = jest.fn()
    const screen = await render(
      <AuthScreenShell
        testID="unit-shell"
        topBarTitle="عنوان اختباري"
        onBackPress={onBack}
        pinnedFooter={<Text testID="unit-footer">تذييل</Text>}
      >
        <Text testID="unit-body">محتوى</Text>
      </AuthScreenShell>
    )

    expect(screen.getByTestId('unit-shell-top-bar')).toBeTruthy()
    expect(screen.getByTestId('unit-shell-kav')).toBeTruthy()
    expect(screen.getByTestId('unit-body')).toBeTruthy()
    expect(screen.getByTestId('unit-footer')).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(AUTH_COPY.common.backLabel))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('(B5) Responsive size class thresholds classify all 9 iPhone portrait sizes accurately', () => {
    expect(selectAuthSizeClass(AUTH_LAYOUT_THRESHOLDS.compactMaxAvailableHeight - 1)).toBe('compact')
    expect(selectAuthSizeClass(AUTH_LAYOUT_THRESHOLDS.compactMaxAvailableHeight)).toBe('regular')
    expect(selectAuthSizeClass(AUTH_LAYOUT_THRESHOLDS.tallMinAvailableHeight - 1)).toBe('regular')
    expect(selectAuthSizeClass(AUTH_LAYOUT_THRESHOLDS.tallMinAvailableHeight)).toBe('tall')

    const matrix = [
      { name: 'SE (375x667)', w: 375, h: 667, top: 20, bottom: 0, hasTopBar: true, expected: 'compact' },
      { name: 'mini/X (375x812)', w: 375, h: 812, top: 47, bottom: 34, hasTopBar: true, expected: 'regular' },
      { name: '14/15/16 (390x844)', w: 390, h: 844, top: 47, bottom: 34, hasTopBar: true, expected: 'regular' },
      { name: '15 Pro (393x852)', w: 393, h: 852, top: 59, bottom: 34, hasTopBar: true, expected: 'regular' },
      { name: '16 Pro (402x874)', w: 402, h: 874, top: 59, bottom: 34, hasTopBar: true, expected: 'regular' },
      { name: '11/XR (414x896)', w: 414, h: 896, top: 48, bottom: 34, hasTopBar: true, expected: 'regular' },
      { name: '14 Plus (428x926)', w: 428, h: 926, top: 47, bottom: 34, hasTopBar: true, expected: 'tall' },
      { name: '15 Pro Max (430x932)', w: 430, h: 932, top: 59, bottom: 34, hasTopBar: true, expected: 'tall' },
      { name: '16 Pro Max (440x956)', w: 440, h: 956, top: 59, bottom: 34, hasTopBar: true, expected: 'tall' },
    ] as const

    for (const row of matrix) {
      const m = computeAuthLayoutMetrics({
        windowWidth: row.w,
        windowHeight: row.h,
        topInset: row.top,
        bottomInset: row.bottom,
        hasTopBar: row.hasTopBar,
      })
      expect(m.sizeClass).toBe(row.expected)
      expect(m.buttonBarPadding).toBe(4)
      expect(m.primaryButtonHeight).toBeGreaterThanOrEqual(44)
      expect(m.secondaryButtonHeight).toBeGreaterThanOrEqual(44)
      if (row.expected === 'regular') {
        expect(m.logoDiscSize).toBe(92)
        expect(m.logoImageSize).toBe(76)
        expect(m.iconTileSize).toBe(72)
      }
    }
  })

  it('(E5) No auth screen contains hard-coded validation message literals from AUTH_VALIDATION_MESSAGES', () => {
    const authScreens = [
      'src/features/auth/pages/LoginPage.tsx',
      'src/features/auth/pages/RegisterPage.tsx',
      'src/features/auth/pages/ConsentPage.tsx',
      'src/features/auth/hooks/useLoginForm.ts',
      'src/features/auth/hooks/useRegisterForm.ts',
      'src/features/auth/hooks/useSocialSignIn.ts',
      'app/(auth)/forgot-password.tsx',
      'app/(auth)/reset-password.tsx',
      'app/(auth)/verify-email.tsx',
    ]
    const rootDir = path.resolve(__dirname, '../..')
    const values = Object.values(AUTH_VALIDATION_MESSAGES)
    const leaks: string[] = []

    for (const rel of authScreens) {
      const src = fs.readFileSync(path.join(rootDir, rel), 'utf8')
      for (const msg of values) {
        if (src.includes(msg)) {
          leaks.push(`${rel} contains literal "${msg}"`)
        }
      }
    }
    expect(leaks).toEqual([])
  })

  it('(D-440) login, forgot, reset and verify keep their submit button above the keyboard with the typed field; register does not', async () => {
    const read = (file: string) => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8')
    const login = read('src/features/auth/pages/LoginPage.tsx')
    expect(login).toContain('<View ref={submitRef}>')
    expect(login.match(/keepVisibleRef=\{submitRef\}/g)).toHaveLength(1)

    const cases = [
      ['forgot-password.tsx', 'forgot-submit-bar'],
      ['reset-password.tsx', 'reset-submit-bar'],
      ['verify-email.tsx', 'verify-submit-bar'],
    ] as const
    for (const [file, barTestID] of cases) {
      const src = read(`app/(auth)/${file}`)
      expect(src).toContain('const submitBarRef = useRef<React.ComponentRef<typeof View>>(null)')
      expect(src).toContain(`<GlassButtonBar ref={submitBarRef} testID="${barTestID}">`)
      expect(src.match(/keepVisibleRef=\{submitBarRef\}/g)).toHaveLength(1)
    }
    expect(read('src/features/auth/pages/RegisterPage.tsx')).not.toContain('keepVisibleRef')
  })

  it('(D-440) register phone field has no oversized iOS lineHeight and keeps its 14pt font', async () => {
    const register = await render(<RegisterScreen />)
    const phoneStyle = StyleSheet.flatten(register.getByTestId('register-phone-input').props.style)
    expect(phoneStyle.lineHeight).toBeUndefined()
    expect(phoneStyle.fontSize).toBe(14)
  })
})
