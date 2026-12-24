import React from 'react'
import ReactTestRenderer from 'react-test-renderer'
import { StatusBar } from 'react-native'
import { useFonts } from 'expo-font'
import RootLayout from '../../app/_layout'
import { AppHeader } from '../../src/components/ui/AppHeader'
import { useAuthStore } from '../../src/store/authStore'
import { APP_FONTS } from '../../src/constants/typography'

jest.mock('expo-font', () => ({ ...jest.requireActual<typeof import('expo-font')>('expo-font'), useFonts: jest.fn(() => [true]) }))

jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn().mockResolvedValue(true),
}))

jest.mock('expo-notifications', () => ({
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}))

jest.mock('expo-router', () => require('./helpers/mockExpoRouter').createExpoRouterMock({
  Stack: () => null,
  useRouter: () => ({ replace: jest.fn() }),
  useSegments: () => ['(tabs)'],
}))

jest.mock('@gorhom/bottom-sheet', () => ({
  BottomSheetModalProvider: ({ children }: any) => <>{children}</>,
}))

jest.mock('../../src/services/notifications', () => ({
  registerForPushNotifications: jest.fn().mockResolvedValue(null),
}))

jest.mock('../../src/services/ChatSyncService', () => ({
  ChatSyncService: { init: jest.fn() },
}))

jest.mock('../../src/components/GlobalSocketHandler', () => ({
  GlobalSocketHandler: () => null,
}))

jest.mock('../../src/components/ui/GlobalToast', () => ({
  GlobalToast: () => null,
}))

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native')
  return {
    GestureHandlerRootView: ({ children, ...props }: any) => <View {...props}>{children}</View>,
  }
})

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => <>{children}</>,
}))

jest.mock('react-native-svg', () => {
  const SvgMock = ({ children }: any) => <>{children}</>
  return {
    __esModule: true,
    default: SvgMock,
    Svg: SvgMock,
    Defs: ({ children }: any) => <>{children}</>,
    Pattern: ({ children }: any) => <>{children}</>,
    Path: () => null,
    Rect: () => null,
  }
})

describe('the root layout and the status bar (D-132 / D-132b)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ReactTestRenderer.act(() => {
      useAuthStore.setState({ isLoading: false, isLoggedIn: false, isGuest: true })
    })
    useAuthStore.getState().initialize = jest.fn()
  })

  it('renders global StatusBar with barStyle="dark-content" in RootLayout', () => {
    let testRenderer: any
    ReactTestRenderer.act(() => {
      testRenderer = ReactTestRenderer.create(<RootLayout />)
    })
    const statusBar = testRenderer.root.findByType(StatusBar)
    expect(statusBar).toBeTruthy()
    expect(statusBar.props.barStyle).toBe('dark-content')
  })

  it('loads the font of the app before the first page', () => {
    ReactTestRenderer.act(() => {
      ReactTestRenderer.create(<RootLayout />)
    })
    expect(useFonts).toHaveBeenCalledWith(APP_FONTS)
  })

  it('renders AppHeader with default theme and enforces barStyle="dark-content"', () => {
    let testRenderer: any
    ReactTestRenderer.act(() => {
      testRenderer = ReactTestRenderer.create(<AppHeader title="Test Title" />)
    })
    const statusBar = testRenderer.root.findByType(StatusBar)
    expect(statusBar).toBeTruthy()
    expect(statusBar.props.barStyle).toBe('dark-content')
  })

  it('renders AppHeader with theme="light" and enforces barStyle="dark-content"', () => {
    let testRenderer: any
    ReactTestRenderer.act(() => {
      testRenderer = ReactTestRenderer.create(<AppHeader title="Test Title" theme="light" />)
    })
    const statusBar = testRenderer.root.findByType(StatusBar)
    expect(statusBar).toBeTruthy()
    expect(statusBar.props.barStyle).toBe('dark-content')
  })
})
