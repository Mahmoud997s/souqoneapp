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

// Mock expo-router
const mockPush = jest.fn()
let mockTabsFocused = true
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

  const emitter = {
    emit: jest.fn(() => ({ defaultPrevented: overrides?.defaultPrevented ?? false })),
  } as any
  const navigateToTab = jest.fn()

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

  return { state, emitter, navigateToTab, descriptors, insets }
}

describe('CustomTabBar, the marble bar of the whole app (prototype Dec 14)', () => {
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

  it('puts the selected tab on a marble pill with the glass edge and a white icon and label', async () => {
    const r = await render(<CustomTabBar {...makeProps({ index: 1 })} />)
    const bar = within(r.getByTestId('custom-tab-bar-content'))
    const pill = within(r.getByTestId('tab-search-pill'))
    const marble = StyleSheet.flatten(pill.getByTestId('tab-search-marble').props.style)
    expect(marble.height).toBe(BottomBarTokens.pillHeight)
    expect(marble.borderRadius).toBe(BottomBarTokens.pillHeight / 2)
    expect(pill.getByTestId('tab-search-marble-edge')).toBeTruthy()
    // A tab never selected draws no pill at all.
    expect(r.queryByTestId('tab-index-pill')).toBeNull()
    expect(StyleSheet.flatten(r.getByText('البحث').props.style).color).toBe(Colors.white)
    expect(bar.getByTestId('icon-Ionicons-search').props.color).toBe(Colors.white)
    expect(StyleSheet.flatten(r.getByText('الرئيسية').props.style).color).toBe(Colors.textMuted)
    expect(bar.getByTestId('icon-Ionicons-home-outline').props.color).toBe(Colors.textMuted)
  })

  it('shows the round marble add button (42) with a white plus and its label, with no camera drawing or picture', async () => {
    const r = await render(<CustomTabBar {...makeProps({ index: 0 })} />)
    expect(r.getByText('أضف إعلان')).toBeTruthy()
    const circle = within(r.getByTestId('tab-post-fab-circle'))
    const marble = StyleSheet.flatten(circle.getByTestId('tab-post-fab-marble').props.style)
    expect(marble.width).toBe(42)
    expect(marble.height).toBe(42)
    expect(circle.getByTestId('tab-post-fab-marble-edge')).toBeTruthy()
    expect(circle.getByTestId('icon-Ionicons-add').props.color).toBe(Colors.white)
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

  it('folds into a marble circle with the open tab\'s white icon', async () => {
    mockNavHidden.value = 1
    const r = await render(<CustomTabBar {...makeProps({ index: 1 })} />)
    const folded = within(r.getByTestId('bottom-bar-collapsed-button'))
    expect(StyleSheet.flatten(folded.getByTestId('bottom-bar-collapsed-marble').props.style).width).toBe(
      BottomBarTokens.collapsedSize,
    )
    expect(folded.getByTestId('icon-Ionicons-search').props.color).toBe(Colors.white)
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
    expect(props.navigateToTab).toHaveBeenCalledWith('search-key')
    expect(within(r.getByTestId('tab-chat-badge')).getByText('4')).toBeTruthy()
  })
})
