import React from 'react'
import { View } from 'react-native'
import { render, fireEvent, cleanup, within, act } from '@testing-library/react-native'
import { CustomTabBar } from '../../../app/(tabs)/_layout'
import { StyleSheet } from 'react-native'
import { BottomBarTokens } from '../../constants/bottomBarTokens'
import { Colors } from '../../constants/colors'

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}))

jest.mock('react-native-svg', () => {
  const React = require('react')
  const { View } = require('react-native')
  const Svg = (props: any) => React.createElement(View, props)
  return { __esModule: true, default: Svg, Svg, Path: Svg }
})

// Mock expo-router
const mockPush = jest.fn()
let mockTabsFocused = true
// Smart home flag on for this viewer.
jest.mock('../../features/home/hooks/useHomeFeedConfig', () => ({
  useHomeFeedConfig: () => ({ enabled: true, isSettled: true, showNewHome: true }),
}))

jest.mock('expo-router', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    useRouter: () => ({
      push: mockPush,
    }),
    useIsFocused: () => mockTabsFocused,
    Tabs: Object.assign(
      (props: any) => React.createElement(View, props),
      {
        Screen: (props: any) => React.createElement(View, props),
      }
    ),
  }
})

// Mock authStore
let mockIsLoggedIn = true
jest.mock('../../store/authStore', () => ({
  useAuthStore: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

// Mock useChatTabUnreadCount
let mockChatUnreadCount = 3
jest.mock('../../hooks/useChat', () => ({
  useChatTabUnreadCount: () => mockChatUnreadCount,
}))

// Mock NavVisibilityContext with mutable shared value
const mockNavHidden = { value: 0 }
jest.mock('../../context/NavVisibilityContext', () => ({
  useNavVisibility: () => ({
    navHidden: mockNavHidden,
  }),
  useOptionalNavVisibility: () => ({
    navHidden: mockNavHidden,
  }),
}))

// Mock useAppReducedMotion
jest.mock('../../utils/listing-detail/useAppReducedMotion', () => ({
  useAppReducedMotion: jest.fn(() => false),
}))

// Mock safe area insets
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 20, left: 0, right: 0 }),
}))

// Mock expo-blur
jest.mock('expo-blur', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    BlurView: (props: any) => React.createElement(View, props),
  }
})

// Mock expo-image
jest.mock('expo-image', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Image: (props: any) => React.createElement(View, { testID: 'mock-expo-image', ...props }),
  }
})

// Mock vector icons
jest.mock('@expo/vector-icons', () => {
  const React = require('react')
  const { View } = require('react-native')
  return {
    Ionicons: (props: any) =>
      React.createElement(View, { testID: `icon-Ionicons-${props.name}`, ...props }),
  }
})

const routes = [
  { key: 'index-key', name: 'index' },
  { key: 'search-key', name: 'search' },
  { key: 'post-key', name: 'post' },
  { key: 'chat-key', name: 'chat' },
  { key: 'profile-key', name: 'profile' },
]

function makeProps(overrides?: {
  index?: number
  defaultPrevented?: boolean
  profileTabBarStyle?: any
}) {
  const index = overrides?.index ?? 0
  const state = {
    index,
    routes,
    routeNames: routes.map((r) => r.name),
    key: 'tabs-state',
    type: 'tab',
    stale: false,
    history: [],
  } as any

  const navigation = {
    emit: jest.fn(() => ({ defaultPrevented: overrides?.defaultPrevented ?? false })),
    navigate: jest.fn(),
  } as any

  const descriptors = {
    'index-key': { options: { title: 'الرئيسية' } },
    'search-key': { options: { title: 'البحث' } },
    'post-key': { options: { title: 'أضف' } },
    'chat-key': { options: { title: 'رسائل' } },
    'profile-key': {
      options: {
        title: 'حسابي',
        tabBarStyle: overrides?.profileTabBarStyle ?? (index === 4 ? { display: 'none' } : undefined),
      },
    },
  } as any

  const insets = { top: 0, bottom: 20, left: 0, right: 0 }

  return { state, navigation, descriptors, insets }
}

describe('CustomTabBar, smart home bar (prototype Dec 12, plan 5.2)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockIsLoggedIn = true
    mockChatUnreadCount = 0
    mockNavHidden.value = 0
    mockTabsFocused = true
  })

  afterEach(() => {
    cleanup()
  })

  it('puts the selected tab on a solid pill with a white icon and label, no bubble or dot', async () => {
    const r = await render(<CustomTabBar {...makeProps({ index: 1 })} />)
    const bar = within(r.getByTestId('custom-tab-bar-content'))
    const pill = StyleSheet.flatten(r.getByTestId('tab-search-solid-pill').props.style)
    expect(pill.backgroundColor).toBe(BottomBarTokens.solidPillBg)
    expect(StyleSheet.flatten(r.getByText('البحث').props.style).color).toBe(Colors.white)
    expect(bar.getByTestId('icon-Ionicons-search').props.color).toBe(Colors.white)
    expect(StyleSheet.flatten(r.getByText('الرئيسية').props.style).color).toBe(Colors.textMuted)
    expect(bar.getByTestId('icon-Ionicons-home-outline').props.color).toBe(Colors.textMuted)
  })

  it('shows the round glass add button with its label, with no camera drawing or picture', async () => {
    const r = await render(<CustomTabBar {...makeProps({ index: 0 })} />)
    expect(r.getByText('أضف إعلان')).toBeTruthy()
    const circle = r.getByTestId('tab-post-fab-circle')
    expect(within(circle).getByTestId('icon-Ionicons-add')).toBeTruthy()
    expect(r.queryByTestId('tab-post-fab-picture')).toBeNull()
    expect(r.queryByTestId('tab-post-fab-drawing')).toBeNull()
    expect(r.queryByTestId('tab-post-fab-face')).toBeNull()
  })

  it('draws the bar in the header search bar surface', async () => {
    const { SearchBarSurface } = require('../../constants/topBarTokens')
    const r = await render(<CustomTabBar {...makeProps({ index: 0 })} />)
    const backing = StyleSheet.flatten(r.getByTestId('custom-tab-bar-backing').props.style)
    expect(backing.backgroundColor).toBe(SearchBarSurface.backingColor)
  })

  it('keeps the add flow: logged in opens posting', async () => {
    const r = await render(<CustomTabBar {...makeProps({ index: 0 })} />)
    await fireEvent.press(r.getByTestId('tab-post-fab'))
    expect(mockPush).toHaveBeenCalledWith('/(modals)/post-category')
  })

  it('keeps the add flow: logged out goes to login first', async () => {
    mockIsLoggedIn = false
    const r = await render(<CustomTabBar {...makeProps({ index: 0 })} />)
    await fireEvent.press(r.getByTestId('tab-post-fab'))
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login?redirect=%2F(modals)%2Fpost-category')
  })

  it('keeps tab presses and the chat badge as they are today', async () => {
    mockChatUnreadCount = 4
    const props = makeProps({ index: 0 })
    const r = await render(<CustomTabBar {...props} />)
    await fireEvent.press(r.getByText('البحث'))
    expect(props.navigation.navigate).toHaveBeenCalledWith('search')
    expect(within(r.getByTestId('chat-tab-badge')).getByText('4')).toBeTruthy()
  })
})
