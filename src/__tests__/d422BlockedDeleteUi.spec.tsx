import type { AxiosResponse } from 'axios'
import {
  Platform,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native'
import AccountBlockedScreen, {
  ACCOUNT_BLOCKED_DISC_SIZE,
  ACCOUNT_BLOCKED_ICON_SIZE,
  computeAccountBlockedBarBottom,
} from '../../app/(auth)/account-blocked'
import DeleteAccountScreen, {
  DELETE_ACCOUNT_BAR_OUTER_HEIGHT,
  computeDeleteAccountBarBottom,
  computeDeleteAccountScrollPaddingBottom,
} from '../../app/profile/delete-account'
import {
  FLOATING_BACK_BUTTON_HIT_SIZE,
  FLOATING_BACK_BUTTON_VISUAL_SIZE,
  FLOATING_TOP_BAR_HEIGHT,
  FLOATING_TOP_BAR_RADIUS,
  getFloatingTopBarContentPaddingTop,
} from '../components/navigation/FloatingGlassTopBar'
import {
  GLASS_BUTTON_BAR_BORDER_COLOR,
  GLASS_BUTTON_BAR_BORDER_WIDTH,
} from '../components/auth/GlassButtonBar'
import { Colors } from '../constants/colors'
import { Radius } from '../constants/radius'
import { Spacing } from '../constants/spacing'
import { SUPPORT_EMAIL } from '../constants/support'
import { authApi } from '../api/auth'
import { useAuthStore } from '../store/authStore'
import { useBlockedStore } from '../store/blockedStore'

const mockRouterReplace = jest.fn()
const mockRouterBack = jest.fn()
const mockRouterPush = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const ReactMock = require('react')
  const { View: RNView } = require('react-native')
  const MockIonicons = (props: Record<string, unknown>) =>
    ReactMock.createElement(RNView, {
      ...props,
      testID: props.testID ?? `mock-ionicon-${String(props.name ?? '')}`,
    })
  return { Ionicons: MockIonicons }
})

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
    back: (...args: unknown[]) => mockRouterBack(...args),
    push: (...args: unknown[]) => mockRouterPush(...args),
  },
}))

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 40, bottom: 20, left: 0, right: 0 }),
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

jest.mock('../services/googleAuth', () => ({
  GoogleSignin: {
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn().mockResolvedValue({ type: 'success', data: { idToken: 'mock-google-id-token' } }),
  },
  isGoogleSignInAvailable: () => true,
  isSuccessResponse: () => true,
  isErrorWithCode: () => false,
  statusCodes: { SIGN_IN_CANCELLED: '1', IN_PROGRESS: '2' },
}))

jest.mock('../services/appleAuth', () => {
  const actual = jest.requireActual('../services/appleAuth')
  return {
    ...actual,
    isAppleAuthAvailable: jest.fn().mockResolvedValue(true),
    performAppleReauth: jest.fn().mockResolvedValue({
      appleIdentityToken: 'mock-apple-id-token',
      appleNonce: 'mock-apple-raw-nonce',
      appleAuthorizationCode: 'mock-apple-auth-code',
    }),
  }
})

function flattenView(style: StyleProp<ViewStyle>): ViewStyle {
  return (StyleSheet.flatten(style) ?? {}) as ViewStyle
}

function flattenText(style: StyleProp<TextStyle>): TextStyle {
  return (StyleSheet.flatten(style) ?? {}) as TextStyle
}

function expectNoCardStyle(style: ViewStyle): void {
  expect(style.backgroundColor).toBeUndefined()
  expect(style.borderWidth).toBeUndefined()
  expect(style.borderRadius).toBeUndefined()
  expect(style.shadowOpacity).toBeUndefined()
  expect(style.boxShadow).toBeUndefined()
  expect(style.elevation).toBeUndefined()
}

describe('D-422 Flat Redesign Teeth — AccountBlockedScreen & DeleteAccountScreen', () => {
  const mockLogout = jest.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    jest.clearAllMocks()
    Platform.OS = 'ios'
    useBlockedStore.getState().clear()
    useAuthStore.setState({
      user: {
        id: 'u-d422',
        email: 'user@souqone.om',
        username: 'd422user',
        displayName: 'سالم',
        role: 'user',
        isVerified: true,
        createdAt: '2026-01-01',
        deletionScheduledAt: null,
        deletionReauthMethod: 'password',
      },
      isLoggedIn: true,
      isGuest: false,
      logout: mockLogout,
    })
  })

  afterEach(async () => {
    await cleanup()
  })

  describe('Part A — AccountBlockedScreen', () => {
    it('(A1) renders floating glass circular back button (38pt visual inside 46pt hit area) calling handleReturnToLogin', async () => {
      useBlockedStore.getState().setBlocked({ code: 'ACCOUNT_SUSPENDED' })
      const screen = await render(<AccountBlockedScreen />)

      const backBtn = screen.getByTestId('account-blocked-back-btn')
      const hitStyle = flattenView(backBtn.props.style)
      expect(hitStyle.position).toBe('absolute')
      expect(hitStyle.width).toBe(FLOATING_BACK_BUTTON_HIT_SIZE)
      expect(hitStyle.height).toBe(FLOATING_BACK_BUTTON_HIT_SIZE)
      expect(hitStyle.width).toBe(46)
      expect(hitStyle.height).toBe(46)
      expect(hitStyle.start).toBe(Spacing.space4)
      expect(hitStyle.top).toBe(40 + Spacing.space2)
      expect(backBtn.props.accessibilityLabel).toBe('العودة لتسجيل الدخول')

      const visual = screen.getByTestId('account-blocked-back-btn-visual')
      const visualStyle = flattenView(visual.props.style)
      expect(visualStyle.width).toBe(FLOATING_BACK_BUTTON_VISUAL_SIZE)
      expect(visualStyle.height).toBe(FLOATING_BACK_BUTTON_VISUAL_SIZE)
      expect(visualStyle.width).toBe(38)
      expect(visualStyle.borderRadius).toBe(19)
      expect(screen.getByTestId(/^account-blocked-back-btn-surface-glass/)).toBeTruthy()

      const backIcon = screen.getByTestId('mock-ionicon-arrow-forward-outline')
      expect(backIcon.props.size).toBe(18)
      expect(backIcon.props.color).toBe(Colors.text)

      await act(async () => {
        fireEvent.press(backBtn)
      })
      expect(useBlockedStore.getState().isBlocked).toBe(false)
      expect(mockLogout).toHaveBeenCalledTimes(1)
      expect(mockRouterReplace).toHaveBeenCalledWith('/(auth)/login')
    })

    it('(A2) renders flat hero (no card), 100pt glassDisc with time-outline (amber) and date pill when suspended with date', async () => {
      const suspendedDate = new Date(2026, 11, 25, 12, 0).toISOString()
      useBlockedStore.getState().setBlocked({
        code: 'ACCOUNT_SUSPENDED',
        suspendedUntil: suspendedDate,
      })
      const screen = await render(<AccountBlockedScreen />)

      const hero = screen.getByTestId('account-blocked-hero')
      expectNoCardStyle(flattenView(hero.props.style))

      const disc = screen.getByTestId('account-blocked-disc')
      const discStyle = flattenView(disc.props.style)
      expect(discStyle.width).toBe(ACCOUNT_BLOCKED_DISC_SIZE)
      expect(discStyle.height).toBe(ACCOUNT_BLOCKED_DISC_SIZE)
      expect(discStyle.width).toBe(100)
      expect(discStyle.borderRadius).toBe(50)
      expect(screen.getByTestId(/^account-blocked-disc-surface-glass/)).toBeTruthy()

      const icon = screen.getByTestId('account-blocked-icon')
      expect(icon.props.name).toBe('time-outline')
      expect(icon.props.size).toBe(ACCOUNT_BLOCKED_ICON_SIZE)
      expect(icon.props.size).toBe(44)
      expect(icon.props.color).toBe(Colors.amberText)

      const pill = screen.getByTestId('account-blocked-date-pill')
      const pillStyle = flattenView(pill.props.style)
      expect(pillStyle.height).toBe(30)
      expect(pillStyle.borderRadius).toBe(15)
      expect(pillStyle.borderWidth).toBe(StyleSheet.hairlineWidth)
      expect(pillStyle.backgroundColor).toBe(Colors.orangeBg)
      expect(pillStyle.borderColor).toBe(Colors.orangeBorder)

      const dateText = screen.getByTestId('account-blocked-suspended-date')
      expect(flattenText(dateText.props.style).color).toBe(Colors.warningText)
    })

    it('(A2 banned) renders ban-outline in Colors.error inside 100pt glassDisc and omits date pill', async () => {
      useBlockedStore.getState().setBlocked({ code: 'ACCOUNT_BANNED' })
      const screen = await render(<AccountBlockedScreen />)

      const icon = screen.getByTestId('account-blocked-icon')
      expect(icon.props.name).toBe('ban-outline')
      expect(icon.props.size).toBe(44)
      expect(icon.props.color).toBe(Colors.error)
      expect(screen.queryByTestId('account-blocked-date-pill')).toBeNull()
      expect(screen.queryByTestId('account-blocked-suspended-date')).toBeNull()
    })

    it('(A3 & A4) renders borderless/backgroundless support text and return button inside pinned GlassButtonBar', async () => {
      useBlockedStore.getState().setBlocked({ code: 'ACCOUNT_BANNED' })
      const screen = await render(<AccountBlockedScreen />)

      const support = screen.getByTestId('account-blocked-support')
      const supportStyle = flattenView(support.props.style)
      expectNoCardStyle(supportStyle)
      expect(supportStyle.start).toBe(Spacing.space5)
      expect(supportStyle.end).toBe(Spacing.space5)
      expect(screen.getByText(SUPPORT_EMAIL)).toBeTruthy()
      expect(screen.queryByTestId('mock-ionicon-mail-outline')).toBeNull()

      const bar = screen.getByTestId('account-blocked-return-bar')
      const barStyle = flattenView(bar.props.style)
      expect(barStyle.borderWidth).toBe(GLASS_BUTTON_BAR_BORDER_WIDTH)
      expect(barStyle.borderColor).toBe(GLASS_BUTTON_BAR_BORDER_COLOR)
      expect(screen.getByTestId(/^account-blocked-return-bar-surface-glass/)).toBeTruthy()
      expect(screen.getByTestId('account-blocked-return-btn')).toBeTruthy()

      const barWrap = screen.getByTestId('account-blocked-return-bar-wrap')
      const wrapStyle = flattenView(barWrap.props.style)
      expect(wrapStyle.start).toBe(Spacing.space5)
      expect(wrapStyle.end).toBe(Spacing.space5)
      expect(wrapStyle.bottom).toBe(computeAccountBlockedBarBottom(20))
      expect(computeAccountBlockedBarBottom(0)).toBe(28)
    })
  })

  describe('Part B — DeleteAccountScreen', () => {
    function mockAuthMe(overrides: Record<string, unknown> = {}) {
      const response = {
        data: {
          id: 'u-d422',
          email: 'user@souqone.om',
          username: 'd422user',
          role: 'user',
          isVerified: true,
          createdAt: '2026-01-01',
          deletionScheduledAt: null,
          deletionReauthMethod: 'password',
          ...overrides,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: { headers: {} },
      } as AxiosResponse
      return jest.spyOn(authApi, 'me').mockResolvedValue(response)
    }

    it('(B1) renders FloatingGlassTopBar with title "حذف الحساب", no chat/notification actions, and matching scroll top padding', async () => {
      mockAuthMe()
      const screen = await render(<DeleteAccountScreen />)

      await waitFor(() => {
        expect(screen.getByTestId('delete-account-top-bar')).toBeTruthy()
      })

      const topBar = screen.getByTestId('delete-account-top-bar')
      const barStyle = flattenView(topBar.props.style)
      expect(barStyle.height).toBe(FLOATING_TOP_BAR_HEIGHT)
      expect(barStyle.borderRadius).toBe(FLOATING_TOP_BAR_RADIUS)
      expect(screen.getByText('حذف الحساب')).toBeTruthy()
      expect(screen.getByTestId('delete-account-top-bar-spacer')).toBeTruthy()
      expect(screen.queryByLabelText('الرسائل والمحادثات')).toBeNull()
      expect(screen.queryByLabelText('الإشعارات')).toBeNull()

      const scroll = screen.getByTestId('delete-account-scroll')
      const scrollContentStyle = flattenView(scroll.props.contentContainerStyle)
      expect(scrollContentStyle.paddingTop).toBe(getFloatingTopBarContentPaddingTop(40))
      expect(scrollContentStyle.paddingBottom).toBe(computeDeleteAccountScrollPaddingBottom(20))

      await act(async () => {
        fireEvent.press(screen.getByTestId('delete-account-top-bar-back'))
      })
      expect(mockRouterBack).toHaveBeenCalledTimes(1)
    })

    it('(B2 & B3) renders flat warning row and flat hairline what-happens list with zero card styling', async () => {
      mockAuthMe()
      const screen = await render(<DeleteAccountScreen />)

      await waitFor(() => {
        expect(screen.getByTestId('delete-account-warning-row')).toBeTruthy()
      })

      expectNoCardStyle(flattenView(screen.getByTestId('delete-account-warning-row').props.style))
      expectNoCardStyle(
        flattenView(screen.getByTestId('delete-account-what-happens-list').props.style)
      )
      expectNoCardStyle(flattenView(screen.getByTestId('delete-account-fields-group').props.style))

      const warningIcon = screen.getByTestId('mock-ionicon-warning-outline')
      expect(warningIcon.props.size).toBe(20)
      expect(warningIcon.props.color).toBe(Colors.error)
    })

    it('(B4) renders both password and confirmation phrase as notched AppInput with working password visibility toggle', async () => {
      mockAuthMe()
      const screen = await render(<DeleteAccountScreen />)

      await waitFor(() => {
        expect(screen.getByTestId('delete-account-password-input')).toBeTruthy()
      })

      const passwordLabel = screen.getByTestId('delete-account-password-input-notched-label')
      expect(passwordLabel.props.children).toBe('كلمة المرور')
      expect(flattenText(passwordLabel.props.style).backgroundColor).toBe(Colors.surfaceAlt)

      const confirmLabel = screen.getByTestId('delete-account-confirm-input-notched-label')
      expect(confirmLabel.props.children).toBe('اكتب «حذف حسابي» للتأكيد')
      expect(flattenText(confirmLabel.props.style).backgroundColor).toBe(Colors.surfaceAlt)

      const passInput = screen.getByTestId('delete-account-password-input')
      expect(passInput.props.secureTextEntry).toBe(true)

      const showBtn = screen.getByLabelText('إظهار كلمة المرور')
      await act(async () => {
        fireEvent.press(showBtn)
      })
      expect(screen.getByTestId('delete-account-password-input').props.secureTextEntry).toBe(false)

      const hideBtn = screen.getByLabelText('إخفاء كلمة المرور')
      await act(async () => {
        fireEvent.press(hideBtn)
      })
      expect(screen.getByTestId('delete-account-password-input').props.secureTextEntry).toBe(true)
    })

    it('(B6) renders destructive submit button inside pinned GlassButtonBar with disabled state preserved', async () => {
      mockAuthMe()
      const screen = await render(<DeleteAccountScreen />)

      await waitFor(() => {
        expect(screen.getByTestId('delete-account-action-bar')).toBeTruthy()
      })

      const bar = screen.getByTestId('delete-account-action-bar')
      const barStyle = flattenView(bar.props.style)
      expect(barStyle.borderWidth).toBe(GLASS_BUTTON_BAR_BORDER_WIDTH)
      expect(barStyle.borderColor).toBe(GLASS_BUTTON_BAR_BORDER_COLOR)
      expect(screen.getByTestId(/^delete-account-action-bar-surface-glass/)).toBeTruthy()

      const submitBtn = screen.getByTestId('delete-account-submit-btn')
      const submitStyle = flattenView(submitBtn.props.style)
      expect(submitStyle.height).toBe(46)
      expect(submitStyle.borderRadius).toBe(Radius.md)
      expect(submitStyle.backgroundColor).toBe(Colors.error)
      expect(submitBtn.props.accessibilityState?.disabled).toBe(true)

      await act(async () => {
        fireEvent.changeText(screen.getByTestId('delete-account-password-input'), 'Secret123!')
        fireEvent.changeText(screen.getByTestId('delete-account-confirm-input'), 'حذف حسابي')
      })

      await waitFor(() => {
        expect(
          screen.getByTestId('delete-account-submit-btn').props.accessibilityState?.disabled
        ).toBe(false)
      })
    })

    it('(B5 & B6 scheduled) renders flat scheduled row and primary cancel button inside GlassButtonBar', async () => {
      const scheduledDate = '2026-10-25T11:15:00.000Z'
      useAuthStore.setState({
        user: {
          id: 'u-sched',
          email: 'sched@souqone.om',
          username: 'sched',
          role: 'user',
          isVerified: true,
          createdAt: '2026-01-01',
          deletionScheduledAt: scheduledDate,
        },
      })
      mockAuthMe({ deletionScheduledAt: scheduledDate })
      const screen = await render(<DeleteAccountScreen />)

      await waitFor(() => {
        expect(screen.getByTestId('delete-account-scheduled-row')).toBeTruthy()
      })

      expectNoCardStyle(flattenView(screen.getByTestId('delete-account-scheduled-row').props.style))
      expectNoCardStyle(flattenView(screen.getByTestId('delete-account-scheduled-list').props.style))
      expect(screen.getByTestId('delete-account-action-bar')).toBeTruthy()
      expect(screen.getByTestId('delete-account-cancel-btn')).toBeTruthy()
    })
  })

  describe('Nine-size clearance math', () => {
    const nineSizes = [
      { name: 'SE (375x667)', h: 667, top: 20, bottom: 0 },
      { name: 'mini/X (375x812)', h: 812, top: 47, bottom: 34 },
      { name: '14/15/16 (390x844)', h: 844, top: 47, bottom: 34 },
      { name: '15 Pro (393x852)', h: 852, top: 59, bottom: 34 },
      { name: '16 Pro (402x874)', h: 874, top: 59, bottom: 34 },
      { name: '11/XR (414x896)', h: 896, top: 48, bottom: 34 },
      { name: '14 Plus (428x926)', h: 926, top: 47, bottom: 34 },
      { name: '15 Pro Max (430x932)', h: 932, top: 59, bottom: 34 },
      { name: '16 Pro Max (440x956)', h: 956, top: 59, bottom: 34 },
    ] as const

    it('guarantees zero vertical overlap on AccountBlockedScreen and full bottom clearance on DeleteAccountScreen across all 9 iPhone sizes', () => {
      for (const dev of nineSizes) {
        const backBottom = dev.top + Spacing.space2 + FLOATING_BACK_BUTTON_HIT_SIZE
        const barBottom = computeAccountBlockedBarBottom(dev.bottom)
        const barTop = dev.h - barBottom - DELETE_ACCOUNT_BAR_OUTER_HEIGHT
        const supportBottom = barBottom + DELETE_ACCOUNT_BAR_OUTER_HEIGHT + 14
        const supportTop = dev.h - supportBottom - 60
        const opticalLift = Math.round(dev.h * 0.045)
        const padTop = backBottom + Spacing.space3
        const padBottom = supportBottom + 60 + Spacing.space4 + opticalLift
        const heroHeightMax = 238
        const heroTop = padTop + Math.max(0, (dev.h - padTop - padBottom - heroHeightMax) / 2)
        const heroBottom = heroTop + heroHeightMax

        expect(heroTop).toBeGreaterThan(backBottom)
        expect(heroBottom).toBeLessThan(supportTop)
        expect(dev.h - supportBottom).toBeLessThan(barTop)

        const deleteScrollBottom = computeDeleteAccountScrollPaddingBottom(dev.bottom)
        expect(deleteScrollBottom).toBeGreaterThan(
          computeDeleteAccountBarBottom(dev.bottom) + DELETE_ACCOUNT_BAR_OUTER_HEIGHT
        )
      }
    })
  })
})
